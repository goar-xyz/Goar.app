import { describe, it, expect } from "vitest";
import fs from "node:fs";

describe("Player One Firestore Security Rules — Dirty Dozen Structural Verification", () => {
  const rules = fs.readFileSync("./firestore.rules", "utf8");

  it("enforces rules_version = 2 and global default-deny catch-all", () => {
    expect(rules).toContain("rules_version = '2';");
    expect(rules).toContain("match /{document=**} {\n      allow read, write: if false;\n    }");
  });

  it("enforces email_verified == true on verified user helper", () => {
    expect(rules).toContain("request.auth.token.email_verified == true");
  });

  it("enforces strict key allowlists and validation blueprints on all entities", () => {
    expect(rules).toContain("function isValidUserProfile(data)");
    expect(rules).toContain("function isValidPublishedGame(data)");
    expect(rules).toContain("function isValidGameLike(data)");
    expect(rules).toContain("function isValidGameComment(data)");
    expect(rules).toContain("function isValidSocialRoom(data)");
    expect(rules).toContain("function isValidRoomOccupant(data)");
    expect(rules).toContain("function isValidRoomMessage(data)");
    expect(rules).toContain("function isValidSocialInvite(data)");
    expect(rules).toContain("existsAfter(");
    expect(rules).toContain("getAfter(");
  });

  it("enforces Master Gate on social room occupants & messages and terminal state locking on invites", () => {
    expect(rules).toContain("exists(/databases/$(database)/documents/social_rooms/$(roomId))");
    expect(rules).toContain("existing().status == 'pending'");
    expect(rules).toContain("existing().toUid == request.auth.uid");
    expect(rules).toContain("data.x is number && data.x >= -24 && data.x <= 24");
  });

  it("enforces PlayDrop public, unlisted, and private visibility controls on published_games", () => {
    expect(rules).toContain("(data.visibility == 'public' || data.visibility == 'unlisted' || data.visibility == 'private')");
    expect(rules).toContain("resource.data.visibility == 'unlisted'");
    expect(rules).toContain("allow list: if resource.data.visibility == 'public';");
  });
});
