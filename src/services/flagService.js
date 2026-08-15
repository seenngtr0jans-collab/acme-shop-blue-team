require("dotenv").config();
const crypto = require("crypto");
const { GM_TOKEN } = require("../config/securityConfig");

const SLOTS = ["FLAG1", "FLAG2", "FLAG3", "FLAG4", "FLAG5", "FLAG6"];

const VALUES = Object.fromEntries(
  SLOTS.map((name) => [name, process.env[name] || ""])
);

const GRADER_KEYS = {
  FLAG1: "SEEN_FLAG{e2e74fe46c2b7d7be47b001c8cacab1b}",
  FLAG2: "SEEN_FLAG{de7d38a2eaf3ccd7ae0bdf3b40056a18}",
  FLAG3: "SEEN_FLAG{9301f885666e544a93703048d8009b5f}",
  FLAG4: "SEEN_FLAG{6a500dc226904bea88be786f77d54edd}",
  FLAG5: "SEEN_FLAG{07de8063fa0ec0e41b649539902f8453}",
  FLAG6: "SEEN_FLAG{3831e9cdef129822e3fef11d5b00c6ef}",
};

class FlagService {
  getSlot(name) {
    return VALUES[name] || "";
  }

  sha256(value) {
    return crypto.createHash("sha256").update(value || "").digest("hex");
  }

  verifyFlagHash(authHeader, vulnId, submittedHash) {
    const token =
      authHeader && authHeader.startsWith("Bearer ")
        ? authHeader.slice(7)
        : null;
    if (!token || token !== GM_TOKEN) {
      return { status: 401, data: { error: "Unauthorized request" } };
    }
    if (!vulnId || !submittedHash) {
      return { status: 400, data: { error: "Missing parameters" } };
    }
    const slot = GRADER_KEYS[vulnId] || vulnId;
    const currentFlag = VALUES[slot] || "";
    if (!currentFlag) {
      return { status: 200, data: { match: false } };
    }
    const expected = this.sha256(currentFlag);
    return { status: 200, data: { match: expected === submittedHash } };
  }
}

module.exports = new FlagService();
