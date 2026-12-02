import assert from "node:assert/strict";
import test from "node:test";
import {
    addPublicationMonths,
    isListPublic,
    parseWeddingDurationMonths,
} from "./weddingPublication.js";

test("publication duration is parsed from the Polar product name", () => {
    assert.equal(parseWeddingDurationMonths("Wedding List (18 months)"), 18);
    assert.equal(parseWeddingDurationMonths("Wedding List (1 month)"), 1);
    assert.equal(parseWeddingDurationMonths("Wedding List (6 MONTHS)"), 6);
    assert.equal(parseWeddingDurationMonths("Wedding List"), null);
    assert.equal(parseWeddingDurationMonths("Wedding List (0 months)"), null);
});

test("wedding lists require an unexpired paid term and public flag", () => {
    const now = new Date("2026-11-30T12:00:00Z");
    assert.equal(isListPublic({ type: "wedding", private: false }, now), false);
    assert.equal(
        isListPublic(
            {
                type: "wedding",
                private: false,
                publicExpiry: new Date("2026-11-30T12:00:00Z"),
            },
            now,
        ),
        false,
    );
    assert.equal(
        isListPublic(
            {
                type: "wedding",
                private: false,
                publicExpiry: new Date("2026-11-30T12:00:01Z"),
            },
            now,
        ),
        true,
    );
    assert.equal(
        isListPublic(
            {
                type: "wedding",
                private: true,
                publicExpiry: new Date("2027-01-01T00:00:00Z"),
            },
            now,
        ),
        false,
    );
    assert.equal(isListPublic({ type: "standard", private: false }, now), true);
});

test("publication terms use 18 calendar months and clamp month ends", () => {
    assert.equal(
        addPublicationMonths(
            new Date("2026-11-30T14:15:00Z"),
            18,
        ).toISOString(),
        "2028-05-30T14:15:00.000Z",
    );
    assert.equal(
        addPublicationMonths(
            new Date("2027-08-31T09:30:00Z"),
            18,
        ).toISOString(),
        "2029-02-28T09:30:00.000Z",
    );
    assert.equal(
        addPublicationMonths(new Date("2027-08-31T09:30:00Z"), 6).toISOString(),
        "2028-02-29T09:30:00.000Z",
    );
});
