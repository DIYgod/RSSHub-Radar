import { describe, expect, it } from "vitest"

import { getPageRSSHub } from "./rsshub"

function recognize(
  url: string,
  source: string[],
  target = "/example/:path",
  host = "www",
) {
  const rules = JSON.stringify({
    "example.com": {
      _name: "Example",
      [host]: [
        { title: "Works", docs: "https://docs.rsshub.app", source, target },
      ],
    },
  })
  return getPageRSSHub({ url, html: "", rules }).map((item) => item.path)
}

describe("getPageRSSHub with :param* wildcard sources", () => {
  it("matches a single segment", () => {
    expect(recognize("https://www.example.com/JURA-230", ["/:path*"])).toEqual([
      "/example/JURA-230",
    ])
  })

  it("matches multiple segments and keeps the slashes", () => {
    expect(recognize("https://www.example.com/star/xvn", ["/:path*"])).toEqual([
      "/example/star/xvn",
    ])
  })

  it("matches the homepage with an empty param", () => {
    // the wildcard may be empty, so `:path` is optional in the target
    expect(recognize("https://www.example.com/", ["/:path*"])).toEqual([
      "/example",
    ])
    // an optional `:path?` in the target is dropped cleanly
    expect(
      recognize("https://www.example.com/", ["/:path*"], "/example/:path?"),
    ).toEqual(["/example"])
  })

  it("matches a wildcard after prefix segments", () => {
    const source = ["/fx57/:section/:path*"]
    const target = "/fx57/:section/:path?"
    expect(
      recognize("https://www.example.com/fx57/news/a/b", source, target),
    ).toEqual(["/fx57/news/a/b"])
    expect(
      recognize("https://www.example.com/fx57/news/a", source, target),
    ).toEqual(["/fx57/news/a"])
    expect(
      recognize("https://www.example.com/fx57/news", source, target),
    ).toEqual(["/fx57/news"])
  })

  it.each([
    ["https://www.example.com/fx57/news", ["/fx57/series/fx57/news"]],
    ["https://www.example.com/fx57/news/a", ["/fx57/series/fx57/news/a"]],
    ["https://www.example.com/fx57/news/a/b", ["/fx57/series/fx57/news/a/b"]],
    ["https://www.example.com/fx57", []],
  ])("fills a `:param*` wildcard in the target for %s", (url, expected) => {
    expect(
      recognize(
        url,
        ["/fx57/:section/:path*"],
        "/fx57/series/fx57/:section/:path*",
      ),
    ).toEqual(expected)
  })

  it.each([
    ["https://www.example.com/", []],
    ["https://www.example.com/one", ["/optional/one"]],
    ["https://www.example.com/one/two", ["/optional/one/two"]],
  ])("keeps ordinary optional params unchanged for %s", (url, expected) => {
    expect(recognize(url, ["/:a/:b?"], "/optional/:a/:b?")).toEqual(expected)
  })

  it("does not match unrelated prefixes", () => {
    expect(
      recognize("https://www.example.com/other/news/a", [
        "/fx57/:section/:path*",
      ]),
    ).toEqual([])
  })

  it("keeps plain splat sources unchanged", () => {
    const source = ["/team/*name"]
    expect(
      recognize("https://www.example.com/team/a/b", source, "/team/:name"),
    ).toEqual(["/team/a/b"])
    expect(
      recognize("https://www.example.com/team", source, "/team/:name"),
    ).toEqual([])
  })
})
