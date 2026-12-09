import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  areAllRequiredFieldsSatisfied,
  getMissingFields,
  mergeCapturedData,
  parseCapturedData,
  stripInvalidRequiredFieldValues,
  type TargetSchema,
} from "./target-schema.ts";

const constructorOnlySchema: TargetSchema = {
  type: "object",
  required: ["constructor"],
  properties: {
    constructor: {
      type: "string",
      description: "Company that constructed the building",
    },
  },
};

const projectSchema: TargetSchema = {
  type: "object",
  required: ["constructor", "project_address"],
  properties: {
    constructor: {
      type: "string",
      description: "Company that constructed the building",
    },
    project_address: {
      type: "string",
      description: "Street address of the project",
    },
  },
};

describe("captured field presence", () => {
  it("does not treat the inherited constructor function as a saved answer", () => {
    const captured = parseCapturedData(JSON.parse("{}"));

    assert.equal(typeof captured.constructor, "function");
    assert.equal(Object.hasOwn(captured, "constructor"), false);
    assert.deepEqual(
      getMissingFields(constructorOnlySchema, captured).map((field) => field.key),
      ["constructor"],
    );
    assert.equal(
      areAllRequiredFieldsSatisfied(constructorOnlySchema, captured),
      false,
    );
  });

  it("still asks for constructor when other required fields are unanswered", () => {
    const captured = parseCapturedData(JSON.parse("{}"));
    const missing = getMissingFields(projectSchema, captured).map(
      (field) => field.key,
    );

    assert.deepEqual(missing, ["constructor", "project_address"]);
    assert.equal(areAllRequiredFieldsSatisfied(projectSchema, captured), false);
  });

  it("accepts an own constructor answer and keeps it across later merges", () => {
    const captured = parseCapturedData(
      JSON.parse('{"constructor":"Acme Builders"}'),
    );

    assert.equal(
      areAllRequiredFieldsSatisfied(constructorOnlySchema, captured),
      true,
    );
    assert.equal(getMissingFields(constructorOnlySchema, captured).length, 0);

    const merged = mergeCapturedData(
      captured,
      { project_address: "1 Main Street" },
      projectSchema,
    );

    assert.equal(merged.constructor, "Acme Builders");
    assert.equal(Object.hasOwn(merged, "constructor"), true);
    assert.deepEqual(getMissingFields(projectSchema, merged).map((field) => field.key), []);
  });

  it("does not keep a required placeholder just because the key exists on the prototype", () => {
    const cleaned = stripInvalidRequiredFieldValues(constructorOnlySchema, {});

    assert.equal(Object.hasOwn(cleaned, "constructor"), false);
    assert.equal(
      areAllRequiredFieldsSatisfied(constructorOnlySchema, cleaned),
      false,
    );
  });

  it("still treats ordinary required values as missing or present", () => {
    const schema: TargetSchema = {
      type: "object",
      required: ["guest_name", "attending"],
      properties: {
        guest_name: { type: "string", description: "Full name of the attendee" },
        attending: { type: "boolean", description: "Whether they are coming" },
      },
    };

    const empty = parseCapturedData({});
    assert.deepEqual(
      getMissingFields(schema, empty).map((field) => field.key),
      ["guest_name", "attending"],
    );

    const skipped = parseCapturedData({ guest_name: "Not Provided", attending: false });
    assert.deepEqual(
      getMissingFields(schema, skipped).map((field) => field.key),
      ["guest_name"],
    );

    const answered = parseCapturedData({
      guest_name: "Alex Johnson",
      attending: false,
    });
    assert.equal(areAllRequiredFieldsSatisfied(schema, answered), true);
  });
});
