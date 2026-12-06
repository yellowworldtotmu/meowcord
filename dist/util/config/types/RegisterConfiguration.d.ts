import { DateOfBirthConfiguration, InstanceInviteConfiguration, PasswordConfiguration, RegistrationEmailConfiguration, RegistrationJoinReasonConfiguration } from "./subconfigurations";
export declare class RegisterConfiguration {
    email: RegistrationEmailConfiguration;
    dateOfBirth: DateOfBirthConfiguration;
    password: PasswordConfiguration;
    joinReason: RegistrationJoinReasonConfiguration;
    requireApproval: boolean;
    disabled: boolean;
    requireCaptcha: boolean;
    requireInvite: boolean;
    instanceInvites: InstanceInviteConfiguration;
    guestsRequireInvite: boolean;
    allowNewRegistration: boolean;
    allowMultipleAccounts: boolean;
    blockIpDataCoThreatTypes: string[];
    blockAsnTypes: string[];
    blockAsns: string[];
    blockAbuseIpDbAboveScore: number;
    incrementingDiscriminators: boolean;
    defaultRights: string;
    enableAbuseIpDb: boolean;
    enableIpData: boolean;
    blacklistedUsernames: string[];
}
//# sourceMappingURL=RegisterConfiguration.d.ts.map