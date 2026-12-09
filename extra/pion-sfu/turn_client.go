package main

import (
	"errors"
	"log"
	"os"
	"strings"
	"sync"

	"github.com/pion/webrtc/v4"
)

var (
	turnClientServersMu sync.RWMutex
	turnClientServers   []webrtc.ICEServer
)

func setTurnClientServers(servers []webrtc.ICEServer) {
	turnClientServersMu.Lock()
	turnClientServers = append([]webrtc.ICEServer(nil), servers...)
	turnClientServersMu.Unlock()
}

func getTurnClientServers() []webrtc.ICEServer {
	turnClientServersMu.RLock()
	defer turnClientServersMu.RUnlock()
	return append([]webrtc.ICEServer(nil), turnClientServers...)
}

// loadTurnClient reads the relay credentials that the server generated for this
// process. With TURN_CLIENT_URLS set, this SFU uses the relay for every peer
// connection instead of advertising a local UDP address that a NAT blocks.
func loadTurnClient() error {
	raw := strings.TrimSpace(os.Getenv("TURN_CLIENT_URLS"))
	if raw == "" {
		return nil
	}

	username := strings.TrimSpace(os.Getenv("TURN_CLIENT_USERNAME"))
	credential := strings.TrimSpace(os.Getenv("TURN_CLIENT_CREDENTIAL"))
	if username == "" || credential == "" {
		return errors.New("TURN_CLIENT_USERNAME and TURN_CLIENT_CREDENTIAL are required with TURN_CLIENT_URLS")
	}

	var urls []string
	for _, value := range strings.Split(raw, ",") {
		if value = strings.TrimSpace(value); value != "" {
			urls = append(urls, value)
		}
	}
	if len(urls) == 0 {
		return errors.New("TURN_CLIENT_URLS has no URLs")
	}

	setTurnClientServers([]webrtc.ICEServer{{
		URLs:       urls,
		Username:   username,
		Credential: credential,
	}})
	log.Printf("TURN client ready with %d relay URL(s)", len(urls))
	return nil
}
