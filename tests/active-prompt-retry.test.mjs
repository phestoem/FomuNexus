import assert from "node:assert/strict";
import test from "node:test";
import {
  buildAgentSkippedFieldValue,
  isActivePromptAlreadyAnswered,
  SKIPPED_FIELD_VALUE,
} from "../lib/nexus/target-schema.ts";

const targetSchema = {
  type: "object",
  required: ["incident_summary", "follow_up_email"],
  properties: {
    incident_summary: { type: "string" },
    follow_up_email: { type: "string" },
  },
};

test("a retry of an already stored prompt is not extracted again", () => {
  assert.equal(
    isActivePromptAlreadyAnswered(
      "incident_summary",
      { incident_summary: "The server crashed at noon" },
      targetSchema,
    ),
    true,
  );
});

test("the first answer for a prompt is still extracted", () => {
  assert.equal(
    isActivePromptAlreadyAnswered(
      "incident_summary",
      {},
      targetSchema,
    ),
    false,
  );
});

test("requests that do not name a prompt keep the previous extraction behavior", () => {
  assert.equal(
    isActivePromptAlreadyAnswered(
      undefined,
      { incident_summary: "The server crashed at noon" },
      targetSchema,
    ),
    false,
  );
});

test("numeric zero and boolean false count as stored answers", () => {
  const schema = {
    type: "object",
    required: ["outage_count", "confirmed"],
    properties: {
      outage_count: { type: "number" },
      confirmed: { type: "boolean" },
    },
  };

  assert.equal(
    isActivePromptAlreadyAnswered("outage_count", { outage_count: 0 }, schema),
    true,
  );
  assert.equal(
    isActivePromptAlreadyAnswered("confirmed", { confirmed: false }, schema),
    true,
  );
});

test("a required placeholder is not treated as a stored answer", () => {
  assert.equal(
    isActivePromptAlreadyAnswered(
      "incident_summary",
      { incident_summary: SKIPPED_FIELD_VALUE },
      targetSchema,
    ),
    false,
  );
});

test("an agent skip already stored for the prompt is not extracted into the next field", () => {
  assert.equal(
    isActivePromptAlreadyAnswered(
      "incident_summary",
      {
        incident_summary: buildAgentSkippedFieldValue(
          "Contextually irrelevant based on previous user sentiment",
        ),
      },
      targetSchema,
    ),
    true,
  );
});
