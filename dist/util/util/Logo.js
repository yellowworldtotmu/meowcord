"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Logo = void 0;
const picocolors_1 = require("picocolors");
const KittyLogo_1 = require("./KittyLogo");
class Logo {
    static async printLogo() {
        await KittyLogo_1.KittyLogo.initialise();
        if (KittyLogo_1.KittyLogo.isSupported)
            KittyLogo_1.KittyLogo.printLogo();
        else
            console.log(this.AsciiLogo);
    }
    static AsciiLogo = (0, picocolors_1.blueBright)(`
  ████      ████     ███████╗██████╗  █████╗  ██████╗███████╗██████╗  █████╗ ██████╗ 
 ███████  ███████    ██╔════╝██╔══██╗██╔══██╗██╔════╝██╔════╝██╔══██╗██╔══██╗██╔══██╗
 ████████████████    ███████╗██████╔╝███████║██║     █████╗  ██████╔╝███████║██████╔╝
█████   ██   █████   ╚════██║██╔═══╝ ██╔══██║██║     ██╔══╝  ██╔══██╗██╔══██║██╔══██╗
██████████████████   ███████║██║     ██║  ██║╚██████╗███████╗██████╔╝██║  ██║██║  ██║
 ████████████████    ╚══════╝╚═╝     ╚═╝  ╚═╝ ╚═════╝╚══════╝╚═════╝ ╚═╝  ╚═╝╚═╝  ╚═╝`.substring(1));
}
exports.Logo = Logo;
//# sourceMappingURL=Logo.js.map