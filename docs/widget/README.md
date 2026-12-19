# Putting online booking on a workshop's website

Set up and turn on the page first: Torqued → **Booking widget**. It shows the exact snippets for that workshop.

| You want | Paste |
| --- | --- |
| Booking form on a page | `<div id="torqued-booking" data-workshop="NAME"></div>` then `<script src="https://torqued.site/widget/v1/embed.js" async></script>` |
| Floating “Book now” button | the same, with `data-variant="button"` (optional `data-colour="#c41300"`, `data-label="Book"`) |
| Site builder strips scripts | `<iframe src="https://torqued.site/book/NAME?embed=1" title="Book online" style="width:100%;max-width:600px;height:900px;border:0"></iframe>` |
| Facebook / Google Business Profile | the link `https://torqued.site/book/NAME` |

**Wix:** Add → Embed Code → Embed HTML. Use the iframe, and drag the box tall (about 900px).

**Squarespace:** Add block → Code, paste the script snippet. Code blocks with scripts need a Business plan or higher; otherwise use an Embed block with the link.

**WordPress:** add a *Custom HTML* block and paste the script snippet. WordPress.com free and personal plans strip scripts: use the iframe.

**Shopify:** Online Store → Pages → the page → **<>** (show HTML), paste the script snippet.

If you list “allowed websites” in the settings, include every address the site uses (`example.co.nz` and `www.example.co.nz`).

These steps are written from how the platforms work generally; none has been tried on a real Wix, Squarespace, WordPress or Shopify site yet.
