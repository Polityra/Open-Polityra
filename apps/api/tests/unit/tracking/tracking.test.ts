import { describe, expect, it } from "vitest";
import { parseOpenSkyStates } from "../../../src/modules/aviation/opensky";
import { classifyVesselType } from "../../../src/modules/maritime/vessel-type";
import { CHOKEPOINTS, isInGate } from "../../../src/modules/maritime/chokepoints";
import { parseNgaDate } from "../../../src/modules/maritime/nga-warnings";
import { parseBboxParam, resolveCountry, listCountries } from "../../../src/modules/countries/catalog";
import { mentionsCountry, normalizeMentionText } from "../../../src/modules/news/country-mention";

describe("OpenSky states parsing", () => {
  it("parses a valid airborne state with unit conversions", () => {
    // [icao24, callsign, origin, ?, ?, lon, lat, altM, onGround, velMs, track, vr, ...]
    const row = ["a1b2c3", "BA123 ", "United States", "", "", -0.1, 51.5, 11000, false, 100, 90, 0, 0, 0, 0, 0, 1700000000];
    const [parsed] = parseOpenSkyStates([row]);
    expect(parsed).toMatchObject({
      icao24: "a1b2c3",
      callsign: "BA123",
      lat: 51.5,
      lon: -0.1,
      altitudeFt: Math.round(11000 * 3.28084),
      groundSpeedKts: 194,
      onGround: false,
    });
  });

  it("drops rows with a malformed icao24 or missing coordinates", () => {
    const badIcao = ["XYZ", "BA1", "X", "", "", 0, 0, 0, false, 0, 0, 0];
    const missingCoords = ["a1b2c3", "BA1", "X", "", "", null, null, 0, false, 0, 0, 0];
    expect(parseOpenSkyStates([badIcao, missingCoords])).toEqual([]);
  });

  it("clamps out-of-domain coordinates", () => {
    const row = ["a1b2c3", "", "X", "", "", 999, -999, 0, false, 0, 0, 0];
    const [parsed] = parseOpenSkyStates([row]);
    expect(parsed.lon).toBe(180);
    expect(parsed.lat).toBe(-90);
  });
});

describe("AIS vessel type classification", () => {
  it("buckets tanker, cargo and other by ITU-R M.1371 codes", () => {
    expect(classifyVesselType(85)).toBe("tanker");
    expect(classifyVesselType(72)).toBe("cargo");
    expect(classifyVesselType(30)).toBe("other");
    expect(classifyVesselType("nonsense")).toBe("other");
  });
});

describe("chokepoint gates", () => {
  it("defines gate geometry for the tracked chokepoints", () => {
    expect(CHOKEPOINTS.length).toBeGreaterThanOrEqual(13);
    const hormuz = CHOKEPOINTS.find((c) => c.name === "Strait of Hormuz");
    expect(hormuz?.a.length).toBeGreaterThan(0);
  });

  it("detects membership inside a gate circle", () => {
    const hormuz = CHOKEPOINTS.find((c) => c.name === "Strait of Hormuz")!;
    const [gate] = hormuz.a;
    expect(isInGate(gate.lat, gate.lon, hormuz.a)).toBe(true);
    expect(isInGate(gate.lat + 5, gate.lon + 5, hormuz.a)).toBe(false);
  });
});

describe("NGA date parsing", () => {
  it("parses the NGA broadcast date format", () => {
    expect(parseNgaDate("081653Z MAY 2024")).toBe(Date.UTC(2024, 4, 8, 16, 53));
    expect(parseNgaDate("")).toBe(0);
  });
});

describe("country catalog", () => {
  it("resolves by ISO2 and by name", () => {
    expect(resolveCountry("US")?.name).toBe("United States of America");
    expect(resolveCountry("united states")?.iso2).toBe("US");
    expect(resolveCountry("ZZ")).toBeNull();
  });

  it("validates bbox parameters", () => {
    expect(parseBboxParam("50,0,55,5")).toEqual({ swLat: 50, swLon: 0, neLat: 55, neLon: 5 });
    expect(parseBboxParam("55,0,50,5")).toBeNull(); // sw north of ne
    expect(parseBboxParam("999,0,50,5")).toBeNull(); // out of domain
    expect(parseBboxParam("a,b,c,d")).toBeNull();
  });

  it("exposes a sorted catalog of 100+ countries", () => {
    expect(listCountries().length).toBeGreaterThan(100);
  });
});

describe("country mention matching", () => {
  it("normalizes diacritics and punctuation", () => {
    expect(normalizeMentionText("Côte d'Ivoire")).toBe("cote d ivoire");
  });

  it("matches a country by alias and by accented name", () => {
    expect(mentionsCountry("Ivory Coast election results", "CI")).toBe(true);
    expect(mentionsCountry("Côte d'Ivoire election results", "CI")).toBe(true);
  });

  it("does not ground South Sudan on Sudan", () => {
    expect(mentionsCountry("South Sudan fighting displaces families", "SD")).toBe(false);
    expect(mentionsCountry("Sudan fighting displaces families", "SD")).toBe(true);
  });

  it("does not ground Guinea on Papua New Guinea", () => {
    expect(mentionsCountry("Papua New Guinea election", "GN")).toBe(false);
    expect(mentionsCountry("Guinea election", "GN")).toBe(true);
  });

  it("returns false for an unknown country code", () => {
    expect(mentionsCountry("Anything at all", "ZZ")).toBe(false);
  });
});
