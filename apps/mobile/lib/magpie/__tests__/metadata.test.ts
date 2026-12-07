import { fetchMetadata, htmlToText, parseMetadata } from "../metadata";

const html = `<html><head>
<title>Fallback &amp; title</title>
<meta property="og:title" content="Pasta &#39;carbonara&#39;">
<meta property='og:description' content="Eggs, cheese &amp; pepper">
<meta property="og:image" content="/img/a.jpg">
<meta property="og:site_name" content="Kitchen">
</head><body></body></html>`;

describe("parseMetadata", () => {
  it("reads Open Graph tags and resolves the picture", () => {
    expect(parseMetadata(html, "https://kitchen.test/p/1")).toEqual({
      title: "Pasta 'carbonara'",
      description: "Eggs, cheese & pepper",
      image: "https://kitchen.test/img/a.jpg",
      siteName: "Kitchen",
    });
  });

  it("falls back to <title> and the host name", () => {
    expect(
      parseMetadata("<title> Hello\n world </title>", "https://www.x.com/a"),
    ).toEqual({
      title: "Hello world",
      description: null,
      image: null,
      siteName: "x.com",
    });
  });
});

describe("htmlToText", () => {
  it("drops scripts and tags and keeps line breaks", () => {
    const text = htmlToText(
      "<head><title>t</title></head><script>var a=1</script><h1>Hi</h1><p>One &amp; two</p><style>p{}</style>",
    );
    expect(text).toBe("Hi\nOne & two");
  });
});

describe("fetchMetadata", () => {
  it("sends the preview agent and parses the page", async () => {
    const fetcher = jest
      .fn()
      .mockResolvedValue({ ok: true, text: async () => html });
    const meta = await fetchMetadata("https://kitchen.test/p/1", fetcher);
    expect(meta?.title).toBe("Pasta 'carbonara'");
    expect(fetcher.mock.calls[0][1].headers["User-Agent"]).toMatch(
      /facebookexternalhit/,
    );
  });

  it("gives null when the fetch fails", async () => {
    const fetcher = jest.fn().mockRejectedValue(new Error("offline"));
    expect(await fetchMetadata("https://x.test", fetcher)).toBeNull();
  });
});
