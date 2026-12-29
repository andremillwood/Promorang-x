import { describe, expect, it } from "vitest";
import { chart, playerSource, secureLink, type Song } from "./model";
describe("Music source boundaries", () => {
  it("constructs provider URLs without passing user query strings", () => {
    expect(
      playerSource(
        "https://open.spotify.com/track/0123456789012345678901?si=test",
      )?.src,
    ).toBe("https://open.spotify.com/embed/track/0123456789012345678901");
    for (const url of [
      "youtu.be/abcdefghijk",
      "youtube.com/watch?v=abcdefghijk",
      "www.youtube.com/shorts/abcdefghijk",
      "youtube.com/live/abcdefghijk",
    ]) {
      expect(playerSource("https://" + url)?.src).toBe(
        "https://www.youtube-nocookie.com/embed/abcdefghijk",
      );
    }
    expect(playerSource("https://audiomack.com/artist/song/one")?.src).toBe(
      "https://audiomack.com/embed/song/artist/one",
    );
  });
  it("does not embed unrelated hosts, unsafe protocols or malformed identifiers", () => {
    for (const url of [
      "javascript:alert(1)",
      "http://youtu.be/abcdefghijk",
      "https://user@youtu.be/abcdefghijk",
      "https://youtu.be:3000/abcdefghijk",
    ])
      expect(secureLink(url)).toBeNull();
    for (const url of [
      "https://youtu.be.example.org/abcdefghijk",
      "https://youtu.be/short",
      "https://open.spotify.com/track/1",
      "https://example.org",
    ])
      expect(playerSource(url)).toBeNull();
  });
  it("ranks votes deterministically and filters before applying limits", () => {
    const songs = Array.from(
      { length: 55 },
      (_, n) =>
        ({
          id: String(n),
          votes: n,
          genre: n % 2 ? "reggae" : "dancehall",
        }) as Song,
    );
    expect(chart(songs, "")).toHaveLength(50);
    expect(chart(songs, "reggae")).toHaveLength(20);
    expect(chart(songs, "reggae")[0].votes).toBe(53);
    expect(
      chart([songs[0], songs[1], { ...songs[1], id: "a" }], "").map(
        (s) => s.id,
      ),
    ).toEqual(["1", "a"]);
  });
});
