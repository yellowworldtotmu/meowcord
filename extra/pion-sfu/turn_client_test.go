package main

import (
	"fmt"
	"net"
	"strings"
	"testing"
	"time"

	"github.com/pion/logging"
	"github.com/pion/webrtc/v4"
)

func freeTurnPort(t *testing.T) int {
	t.Helper()
	for attempt := 0; attempt < 10; attempt++ {
		tcp, err := net.Listen("tcp4", "127.0.0.1:0")
		if err != nil {
			t.Fatal(err)
		}
		port := tcp.Addr().(*net.TCPAddr).Port
		udp, err := net.ListenPacket("udp4", fmt.Sprintf("127.0.0.1:%d", port))
		tcp.Close()
		if err == nil {
			udp.Close()
			return port
		}
	}
	t.Fatal("no free TURN port")
	return 0
}

func startTestTurnServer(t *testing.T, secret string) int {
	t.Helper()
	port := freeTurnPort(t)

	t.Setenv("TURN_SECRET", secret)
	t.Setenv("TURN_PUBLIC_IP", "127.0.0.1")
	t.Setenv("TURN_PORT", fmt.Sprint(port))
	t.Setenv("TURN_RELAY_PORT_MIN", "52100")
	t.Setenv("TURN_RELAY_PORT_MAX", "52110")
	t.Setenv("TURN_ALLOW_PRIVATE_PEERS", "1")

	cfg, enabled, err := turnConfigFromEnv("127.0.0.1")
	if err != nil {
		t.Fatal(err)
	}
	if !enabled {
		t.Fatal("TURN server is disabled")
	}

	loggerFactory := logging.NewDefaultLoggerFactory()
	loggerFactory.DefaultLogLevel = logging.LogLevelError
	guard := newTurnGuard(secret)
	guard.allowPrivate = true
	server, err := startTurnWithGuard(cfg, loggerFactory, guard)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = server.Close() })
	return port
}

func waitGathering(t *testing.T, complete <-chan struct{}) {
	t.Helper()
	select {
	case <-complete:
	case <-time.After(15 * time.Second):
		t.Fatal("timed out waiting for ICE gathering")
	}
}

func firstCandidateIP(t *testing.T, sdp string) string {
	t.Helper()
	for _, line := range strings.Split(sdp, "\n") {
		if !strings.HasPrefix(line, "a=candidate:") {
			continue
		}
		parts := strings.Fields(line)
		if len(parts) >= 6 && net.ParseIP(parts[4]).To4() != nil {
			return parts[4]
		}
	}
	t.Fatal("no IPv4 candidate in SDP")
	return ""
}

func TestTurnClientGathersRelayCandidate(t *testing.T) {
	const secret = "turn-client-test-secret"
	port := startTestTurnServer(t, secret)

	username := fmt.Sprintf("%d:127.0.0.1:test", time.Now().Add(time.Hour).Unix())
	pc, err := webrtc.NewPeerConnection(webrtc.Configuration{
		ICEServers: []webrtc.ICEServer{{
			URLs:       []string{fmt.Sprintf("turn:127.0.0.1:%d?transport=udp", port)},
			Username:   username,
			Credential: turnPassword(secret, username),
		}},
		ICETransportPolicy: webrtc.ICETransportPolicyRelay,
	})
	if err != nil {
		t.Fatal(err)
	}
	defer pc.Close()
	if _, err := pc.CreateDataChannel("test", nil); err != nil {
		t.Fatal(err)
	}

	gathering := webrtc.GatheringCompletePromise(pc)
	offer, err := pc.CreateOffer(nil)
	if err != nil {
		t.Fatal(err)
	}
	if err := pc.SetLocalDescription(offer); err != nil {
		t.Fatal(err)
	}
	waitGathering(t, gathering)

	local := pc.LocalDescription()
	if local == nil || !strings.Contains(local.SDP, " typ relay") {
		t.Fatalf("no relay candidate in local SDP:\n%s", local.SDP)
	}
}

func TestTurnRelayConnectsPeers(t *testing.T) {
	const secret = "turn-relay-test-secret"
	port := startTestTurnServer(t, secret)

	client, err := webrtc.NewPeerConnection(webrtc.Configuration{})
	if err != nil {
		t.Fatal(err)
	}
	defer client.Close()
	dataChannel, err := client.CreateDataChannel("test", nil)
	if err != nil {
		t.Fatal(err)
	}
	offerGathering := webrtc.GatheringCompletePromise(client)
	offer, err := client.CreateOffer(nil)
	if err != nil {
		t.Fatal(err)
	}
	if err := client.SetLocalDescription(offer); err != nil {
		t.Fatal(err)
	}
	waitGathering(t, offerGathering)
	clientDescription := client.LocalDescription()
	if clientDescription == nil {
		t.Fatal("client has no local description")
	}
	peerIP := firstCandidateIP(t, clientDescription.SDP)

	username := fmt.Sprintf("%d:%s:test", time.Now().Add(time.Hour).Unix(), peerIP)
	sfu, err := webrtc.NewPeerConnection(webrtc.Configuration{
		ICEServers: []webrtc.ICEServer{{
			URLs:       []string{fmt.Sprintf("turn:127.0.0.1:%d?transport=udp", port)},
			Username:   username,
			Credential: turnPassword(secret, username),
		}},
		ICETransportPolicy: webrtc.ICETransportPolicyRelay,
	})
	if err != nil {
		t.Fatal(err)
	}
	defer sfu.Close()

	received := make(chan string, 1)
	sfu.OnDataChannel(func(channel *webrtc.DataChannel) {
		channel.OnMessage(func(message webrtc.DataChannelMessage) {
			received <- string(message.Data)
		})
	})
	dataChannel.OnOpen(func() {
		_ = dataChannel.SendText("hello over turn")
	})

	if err := sfu.SetRemoteDescription(*clientDescription); err != nil {
		t.Fatal(err)
	}
	answerGathering := webrtc.GatheringCompletePromise(sfu)
	answer, err := sfu.CreateAnswer(nil)
	if err != nil {
		t.Fatal(err)
	}
	if err := sfu.SetLocalDescription(answer); err != nil {
		t.Fatal(err)
	}
	waitGathering(t, answerGathering)
	sfuDescription := sfu.LocalDescription()
	if sfuDescription == nil {
		t.Fatal("SFU has no local description")
	}
	if err := client.SetRemoteDescription(*sfuDescription); err != nil {
		t.Fatal(err)
	}

	select {
	case message := <-received:
		if message != "hello over turn" {
			t.Fatalf("unexpected message: %q", message)
		}
	case <-time.After(20 * time.Second):
		t.Fatal("timed out waiting for the data channel over TURN")
	}
}
