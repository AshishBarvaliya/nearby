import { beforeEach, describe, expect, it, vi } from "vitest";
import { autocomplete } from "./autocomplete";

const fetchMock = vi.fn<typeof fetch>();
const session = "11111111-1111-4111-8111-111111111111";

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

describe("autocomplete", () => {
  it("maps Google predictions into suggestion rows", async () => {
    fetchMock.mockResolvedValue(
      Response.json({
        suggestions: [
          {
            placePrediction: {
              placeId: "surat-in",
              text: { text: "Surat, Gujarat, India", matches: [{ endOffset: 5 }] },
              structuredFormat: {
                mainText: { text: "Surat" },
                secondaryText: { text: "Gujarat, India" },
              },
            },
          },
          { queryPrediction: { text: { text: "surat hotels" } } },
        ],
      }),
    );

    expect(await autocomplete("surat", session)).toEqual({
      ok: true,
      data: [
        {
          id: "surat-in",
          label: "Surat",
          secondary: "Gujarat, India",
          matchEnd: 5,
        },
      ],
    });
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(
      "https://places.googleapis.com/v1/places:autocomplete",
    );
  });

  it("fails when Google denies the request", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 403 }));

    expect(await autocomplete("surat", session)).toMatchObject({
      ok: false,
      error: { code: "UPSTREAM_UNAVAILABLE" },
    });
  });
});
