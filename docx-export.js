/* BubiPad: exportación a Word (.docx) sin librerías.
 * Parte del HTML que genera la vista previa, así Word muestra lo mismo que BubiPad. */
(function () {
  "use strict";
  const enc = new TextEncoder();
  const esc = s => String(s).replace(/[^\t\n\r\x20-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  function crc32(d) {
    let c = -1;
    for (let i = 0; i < d.length; i++) {
      c ^= d[i];
      for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xEDB88320 & -(c & 1));
    }
    return (c ^ -1) >>> 0;
  }
  // ZIP sin compresión
  function zip(files) {
    const parts = [], central = [];
    let off = 0, clen = 0;
    const rec = (size, fields) => {
      const v = new DataView(new ArrayBuffer(size));
      for (const [p, n, val] of fields) n === 2 ? v.setUint16(p, val, true) : v.setUint32(p, val, true);
      return new Uint8Array(v.buffer);
    };
    for (const [name, content] of files) {
      const n = enc.encode(name), d = typeof content === "string" ? enc.encode(content) : content, crc = crc32(d);
      const local = rec(30, [[0,4,0x04034b50],[4,2,20],[6,2,0x800],[12,2,33],[14,4,crc],[18,4,d.length],[22,4,d.length],[26,2,n.length]]);
      const cen = rec(46, [[0,4,0x02014b50],[4,2,20],[6,2,20],[8,2,0x800],[14,2,33],[16,4,crc],[20,4,d.length],[24,4,d.length],[28,2,n.length],[42,4,off]]);
      parts.push(local, n, d);
      central.push(cen, n);
      off += 30 + n.length + d.length;
      clen += 46 + n.length;
    }
    const end = rec(22, [[0,4,0x06054b50],[8,2,files.length],[10,2,files.length],[12,4,clen],[16,4,off]]);
    return new Blob([...parts, ...central, end], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
  }

  async function png(img) {
    const draw = im => {
      const c = document.createElement("canvas");
      c.width = im.naturalWidth; c.height = im.naturalHeight;
      c.getContext("2d").drawImage(im, 0, 0);
      const bin = atob(c.toDataURL("image/png").split(",")[1]);
      return { data: Uint8Array.from(bin, x => x.charCodeAt(0)), w: c.width, h: c.height };
    };
    if (!img.naturalWidth) return null;
    try { return draw(img); } catch (_) {}
    try {   // imagen externa: solo si su servidor permite CORS
      const im = new Image(); im.crossOrigin = "anonymous"; im.src = img.src;
      await im.decode();
      return draw(im);
    } catch (_) { return null; }
  }

  async function build(root) {
    const rels = [], media = [], nums = [], body = [];
    const addRel = (type, target, external) => {
      const id = "rId" + (rels.length + 10);
      rels.push(`<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/${type}" Target="${esc(target)}"${external ? ' TargetMode="External"' : ""}/>`);
      return id;
    };
    const run = (text, f) => {
      const p = (f.link ? '<w:rStyle w:val="Hyperlink"/>' : "") +
        (f.code ? '<w:rFonts w:ascii="Consolas" w:hAnsi="Consolas" w:cs="Consolas"/>' : "") +
        (f.b ? "<w:b/>" : "") + (f.i ? "<w:i/>" : "") + (f.s ? "<w:strike/>" : "") +
        (f.mark ? '<w:highlight w:val="yellow"/>' : "") + (f.u ? '<w:u w:val="single"/>' : "") +
        (f.va ? `<w:vertAlign w:val="${f.va}"/>` : "");
      return `<w:r><w:rPr>${p}</w:rPr>${text.split("\n").map(l => `<w:t xml:space="preserve">${esc(l)}</w:t>`).join("<w:br/>")}</w:r>`;
    };
    const FMT = { STRONG:{b:1}, B:{b:1}, EM:{i:1}, I:{i:1}, DEL:{s:1}, S:{s:1}, CODE:{code:1}, KBD:{code:1}, MARK:{mark:1}, U:{u:1}, SUP:{va:"superscript"}, SUB:{va:"subscript"} };
    const BLOCK = /^(P|H[1-6]|UL|OL|LI|PRE|BLOCKQUOTE|TABLE|HR|DIV|SECTION|ARTICLE|DL|DT|DD|FIGURE|DETAILS|SUMMARY)$/;

    async function inline(node, f) {
      if (node.nodeType === 3) return run(f.pre ? node.data : node.data.replace(/\s+/g, " "), f);
      if (node.nodeType !== 1) return "";
      const tag = node.tagName;
      if (tag === "BR") return "<w:r><w:br/></w:r>";
      if (tag === "INPUT") return run(node.checked || node.hasAttribute("checked") ? "☒ " : "☐ ", f);
      if (tag === "IMG") {
        const im = await png(node);
        if (!im) return run(`[imagen: ${node.alt || node.dataset.internalImage || node.src}]`, f);
        const k = Math.min(1, 600 / im.w, 850 / im.h), cx = Math.round(im.w * k * 9525), cy = Math.round(im.h * k * 9525);
        const n = media.length + 1;
        media.push([`word/media/image${n}.png`, im.data]);
        const id = addRel("image", `media/image${n}.png`);
        return `<w:r><w:drawing><wp:inline><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${n}" name="Imagen ${n}" descr="${esc(node.alt || "")}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${n}" name="image${n}.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"/></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
      }
      const href = tag === "A" && node.getAttribute("href");
      const external = href && /^(https?:|mailto:)/i.test(href);
      const nf = { ...f, ...FMT[tag], ...(external ? { link: 1 } : {}) };
      let out = "";
      for (const c of node.childNodes) out += await inline(c, nf);
      return external ? `<w:hyperlink r:id="${addRel("hyperlink", href, true)}">${out}</w:hyperlink>` : out;
    }

    const para = (runs, o = {}) => "<w:p><w:pPr>" +
      (o.style ? `<w:pStyle w:val="${o.style}"/>` : "") +
      (o.num ? `<w:numPr><w:ilvl w:val="${o.level}"/><w:numId w:val="${o.num}"/></w:numPr>` : "") +
      (o.indent ? `<w:ind w:left="${o.indent}"/>` : "") +
      (o.align ? `<w:jc w:val="${o.align}"/>` : "") + `</w:pPr>${runs}</w:p>`;

    // Recorre los hijos: agrupa el texto suelto en párrafos y procesa los bloques
    async function walk(el, ctx) {
      let buf = "", first = true;
      const flush = () => {
        if (buf.replace(/<w:t xml:space="preserve"> *<\/w:t>|<w:r><w:rPr><\/w:rPr><\/w:r>/g, "")) {
          // Solo el primer párrafo de un elemento de lista lleva viñeta
          const num = ctx.li && !ctx.li.used ? ctx.li.num : 0;
          if (ctx.li) ctx.li.used = true;
          body.push(para(buf, { style: ctx.style, num, level: ctx.level, indent: num ? 0 : ctx.indent, align: ctx.align }));
          first = false;
        }
        buf = "";
      };
      for (const c of el.childNodes) {
        const tag = c.tagName;
        if (!tag || !BLOCK.test(tag)) {
          if (tag || c.data.trim() || buf) buf += await inline(c, ctx.fmt || {});
          continue;
        }
        flush();
        if (/^H[1-6]$/.test(tag)) await walk(c, { ...ctx, style: "Heading" + tag[1] });
        else if (tag === "UL" || tag === "OL") {
          const level = ctx.list ? Math.min(ctx.level + 1, 8) : 0;
          nums.push({ ordered: tag === "OL", start: +c.getAttribute("start") || 1, level });
          const num = nums.length;
          for (const li of c.children) {
            const task = li.querySelector(":scope > input, :scope > p > input");
            const item = { num: task ? 0 : num, used: false };
            await walk(li, { ...ctx, list: true, level, li: item, indent: 720 * (level + 1) });
          }
        } else if (tag === "BLOCKQUOTE") await walk(c, { ...ctx, style: "Quote", indent: (ctx.indent || 0) + 567, li: null });
        else if (tag === "PRE") body.push(para(run(c.textContent.replace(/\n$/, ""), { pre: 1 }), { style: "Code", indent: ctx.indent }));
        else if (tag === "HR") body.push('<w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="999999"/></w:pBdr></w:pPr></w:p>');
        else if (tag === "TABLE") await table(c);
        else await walk(c, ctx);
      }
      flush();
      return first;
    }

    async function table(t) {
      const rows = [...t.rows], cols = Math.max(1, ...rows.map(r => r.cells.length)), w = Math.floor(9070 / cols);
      let xml = '<w:tbl><w:tblPr><w:tblStyle w:val="TableGrid"/><w:tblW w:w="' + w * cols + '" w:type="dxa"/></w:tblPr><w:tblGrid>' +
        `<w:gridCol w:w="${w}"/>`.repeat(cols) + "</w:tblGrid>";
      for (const r of rows) {
        xml += "<w:tr>";
        for (let i = 0; i < cols; i++) {
          const cell = r.cells[i];
          let runs = "";
          const align = cell && (cell.align || cell.style.textAlign);
          if (cell) for (const c of cell.childNodes) runs += await inline(c, cell.tagName === "TH" ? { b: 1 } : {});
          xml += `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/></w:tcPr>${para(runs, { align: align === "center" || align === "right" ? align : "" })}</w:tc>`;
        }
        xml += "</w:tr>";
      }
      body.push(xml + "</w:tbl>", "<w:p/>");
    }

    await walk(root, { level: 0 });

    const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
    const R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
    const CT = "application/vnd.openxmlformats-officedocument.wordprocessingml.";
    const style = (id, name, p, r, type = "paragraph") => `<w:style w:type="${type}" w:styleId="${id}"><w:name w:val="${name}"/>${type === "paragraph" ? `<w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr>${p}</w:pPr>` : ""}<w:rPr>${r}</w:rPr></w:style>`;
    const styles = `${X}<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="22"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>` +
      [32, 28, 26, 24, 22, 22].map((sz, i) => style("Heading" + (i + 1), "heading " + (i + 1), `<w:keepNext/><w:spacing w:before="240" w:after="120"/><w:outlineLvl w:val="${i}"/>`, `<w:b/><w:sz w:val="${sz}"/>`)).join("") +
      style("Quote", "Quote", "", '<w:i/><w:color w:val="555555"/>') +
      style("Code", "Code", '<w:shd w:val="clear" w:color="auto" w:fill="F2F2F2"/><w:spacing w:line="240" w:lineRule="auto"/>', '<w:rFonts w:ascii="Consolas" w:hAnsi="Consolas" w:cs="Consolas"/><w:sz w:val="19"/>') +
      style("Hyperlink", "Hyperlink", "", '<w:color w:val="0563C1"/><w:u w:val="single"/>', "character") +
      '<w:style w:type="table" w:styleId="TableGrid"><w:name w:val="Table Grid"/><w:tblPr><w:tblBorders>' +
      ["top", "left", "bottom", "right", "insideH", "insideV"].map(s => `<w:${s} w:val="single" w:sz="4" w:color="999999"/>`).join("") +
      "</w:tblBorders></w:tblPr></w:style></w:styles>";

    // Una definición por lista, para que cada numeración empiece de nuevo
    const numbering = `${X}<w:numbering ${W}>` +
      nums.map((n, i) => `<w:abstractNum w:abstractNumId="${i}">` + Array.from({ length: 9 }, (_, l) =>
        `<w:lvl w:ilvl="${l}"><w:start w:val="${l === n.level ? n.start : 1}"/><w:numFmt w:val="${n.ordered ? "decimal" : "bullet"}"/><w:lvlText w:val="${n.ordered ? `%${l + 1}.` : "•"}"/><w:pPr><w:ind w:left="${720 * (l + 1)}" w:hanging="360"/></w:pPr></w:lvl>`).join("") + "</w:abstractNum>").join("") +
      nums.map((_, i) => `<w:num w:numId="${i + 1}"><w:abstractNumId w:val="${i}"/></w:num>`).join("") + "</w:numbering>";

    const doc = `${X}<w:document ${W} xmlns:r="${R}" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>${body.join("") || "<w:p/>"}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1418" w:right="1418" w:bottom="1418" w:left="1418" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`;

    const rel = (id, type, target) => `<Relationship Id="${id}" Type="${R}/${type}" Target="${target}"/>`;
    const RELS = x => `${X}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${x}</Relationships>`;
    const over = (part, type) => `<Override PartName="/word/${part}.xml" ContentType="${CT}${type}+xml"/>`;
    return zip([
      ["[Content_Types].xml", `${X}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/>${over("document", "document.main")}${over("styles", "styles")}${over("numbering", "numbering")}</Types>`],
      ["_rels/.rels", RELS(rel("rId1", "officeDocument", "word/document.xml"))],
      ["word/document.xml", doc],
      ["word/styles.xml", styles],
      ["word/numbering.xml", numbering],
      ["word/_rels/document.xml.rels", RELS(rel("rId1", "styles", "styles.xml") + rel("rId2", "numbering", "numbering.xml") + rels.join(""))],
      ...media,
    ]);
  }
  window.BPDocx = { build };
})();
