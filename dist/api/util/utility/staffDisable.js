"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.staffDisableColumns = exports.withStaffDisabled = exports.isStaffDisabled = exports.STAFF_DISABLED_FLAG = void 0;
const schemas_1 = require("@spacebar/schemas");
exports.STAFF_DISABLED_FLAG = schemas_1.UserFlags.FLAGS.DISABLED;
const isStaffDisabled = (flags) => (BigInt(flags ?? 0) & exports.STAFF_DISABLED_FLAG) !== 0n;
exports.isStaffDisabled = isStaffDisabled;
const withStaffDisabled = (flags, disabled) => Number(disabled ? BigInt(flags ?? 0) | exports.STAFF_DISABLED_FLAG : BigInt(flags ?? 0) & ~exports.STAFF_DISABLED_FLAG);
exports.withStaffDisabled = withStaffDisabled;
const staffDisableColumns = () => ({ disabled: true, flags: () => `flags | ${exports.STAFF_DISABLED_FLAG}` });
exports.staffDisableColumns = staffDisableColumns;
//# sourceMappingURL=staffDisable.js.map