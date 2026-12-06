"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RegistrationEmailConfiguration = void 0;
class RegistrationEmailConfiguration {
    required = false;
    allowlist = false;
    blocklist = true;
    domains = []; // TODO: efficiently save domain blocklist in database
}
exports.RegistrationEmailConfiguration = RegistrationEmailConfiguration;
//# sourceMappingURL=Email.js.map