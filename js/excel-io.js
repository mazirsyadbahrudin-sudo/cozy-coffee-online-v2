/* ============================================================
   COZY COFFEE — Native Microsoft Excel (.xlsx) Integration
   - Multi-sheet .xlsx generator with styles, formulas & charts
   - Individual exports for all 11 database tables
   - Downloadable .xlsx Import Template
   - Native .xlsx Parser, Validator & Safe Importer
   ============================================================ */
window.CC = window.CC || {};

(function (CC) {
  'use strict';

  const sum = (arr, fn) => arr.reduce((s, x) => s + (Number(fn(x)) || 0), 0);

  function xmlEsc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function safeSheetName(name) {
    return String(name || 'Sheet')
      .replace(/[\\\/\?\*\[\]:]/g, ' ')
      .trim()
      .slice(0, 31) || 'Sheet';
  }

  function colLetter(n) {
    let s = '';
    let num = n;
    while (num > 0) {
      const rem = (num - 1) % 26;
      s = String.fromCharCode(65 + rem) + s;
      num = Math.floor((num - 1) / 26);
    }
    return s;
  }

  function colIndex(letters) {
    let idx = 0;
    for (let i = 0; i < letters.length; i++) {
      idx = idx * 26 + (letters.charCodeAt(i) - 64);
    }
    return idx;
  }

  // Style indices matching stylesXml() below
  const S = {
    DEFAULT: 0,
    TITLE: 1,       // Espresso banner white bold 14pt
    SUBTITLE: 2,    // Cream bar muted italic 10pt
    SECTION: 3,     // Beige section heading bold brown
    TH: 4,          // Table header espresso white bold
    TXT: 5,         // Text normal
    TXT_ALT: 6,     // Text zebra cream
    CUR: 7,         // Rupiah "Rp "#,##0
    CUR_ALT: 8,     // Rupiah zebra
    INT: 9,         // Integer #,##0
    INT_ALT: 10,    // Integer zebra
    DEC: 11,        // Decimal #,##0.##
    DEC_ALT: 12,    // Decimal zebra
    PCT: 13,        // Percent 0.0%
    PCT_ALT: 14,    // Percent zebra
    SUM_TXT: 15,    // Summary label bold
    SUM_CUR: 16,    // Summary Rupiah bold
    SUM_INT: 17,    // Summary Integer bold
    SUM_PCT: 18,    // Summary Percent bold
    KPI_LBL: 19,    // KPI card label
    KPI_CUR: 20,    // KPI card Rupiah big bold
    KPI_INT: 21,    // KPI card Integer big bold
    KPI_PCT: 22,    // KPI card Percent big bold
    OK: 23,         // Green badge cell
    WARN: 24,       // Amber badge cell
    DANGER: 25,     // Red badge cell
    TXT_CENTER: 26, // Centered text
    TXT_CENTER_ALT: 27
  };

  function buildStylesXml() {
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="4">
    <numFmt numFmtId="164" formatCode="&quot;Rp &quot;#,##0;&quot;-Rp &quot;#,##0;&quot;Rp &quot;0"/>
    <numFmt numFmtId="165" formatCode="#,##0"/>
    <numFmt numFmtId="166" formatCode="#,##0.##"/>
    <numFmt numFmtId="167" formatCode="0.0%"/>
  </numFmts>
  <fonts count="8">
    <font><sz val="10"/><color rgb="FF2E1C13"/><name val="Calibri"/></font>
    <font><b/><sz val="14"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><i/><sz val="10"/><color rgb="FF5E3A26"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FF4A2C1D"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF4A2C1D"/><name val="Calibri"/></font>
    <font><b/><sz val="14"/><color rgb="FF4A2C1D"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF2A7B56"/><name val="Calibri"/></font>
  </fonts>
  <fills count="9">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF4A2C1D"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF4EDE2"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFAF6F0"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFEFE4D4"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFEAF6F0"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFDF3E3"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFCECEC"/></patternFill></fill>
  </fills>
  <borders count="3">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFE8DCD0"/></left>
      <right style="thin"><color rgb="FFE8DCD0"/></right>
      <top style="thin"><color rgb="FFE8DCD0"/></top>
      <bottom style="thin"><color rgb="FFE8DCD0"/></bottom>
      <diagonal/>
    </border>
    <border>
      <left style="thin"><color rgb="FFD4BEA1"/></left>
      <right style="thin"><color rgb="FFD4BEA1"/></right>
      <top style="medium"><color rgb="FF4A2C1D"/></top>
      <bottom style="medium"><color rgb="FF4A2C1D"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="28">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" indent="1"/></xf>
    <xf numFmtId="0" fontId="2" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" indent="1"/></xf>
    <xf numFmtId="0" fontId="3" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" indent="1"/></xf>
    <xf numFmtId="0" fontId="4" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="4" borderId="1" xfId="0" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
    <xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="164" fontId="0" fillId="4" borderId="1" xfId="0" applyNumberFormat="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="165" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="165" fontId="0" fillId="4" borderId="1" xfId="0" applyNumberFormat="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="166" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="166" fontId="0" fillId="4" borderId="1" xfId="0" applyNumberFormat="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="167" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="167" fontId="0" fillId="4" borderId="1" xfId="0" applyNumberFormat="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="0" fontId="5" fillId="5" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>
    <xf numFmtId="164" fontId="5" fillId="5" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="165" fontId="5" fillId="5" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="167" fontId="5" fillId="5" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="0" fontId="5" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" indent="1"/></xf>
    <xf numFmtId="164" fontId="6" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="165" fontId="6" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="167" fontId="6" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="7" fillId="6" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="5" fillId="7" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="5" fillId="8" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="4" borderId="1" xfId="0" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
  </cellXfs>
</styleSheet>`;
  }

  // Cell descriptor helper: string | number | { v, f, s }
  function cellXml(colNum, rowNum, cell) {
    const ref = `${colLetter(colNum)}${rowNum}`;
    if (cell == null) return '';
    if (typeof cell === 'object' && !Array.isArray(cell)) {
      const styleAttr = cell.s != null ? ` s="${cell.s}"` : '';
      if (cell.f) {
        const isNumVal = typeof cell.v === 'number' && isFinite(cell.v);
        const typeAttr = (!isNumVal && cell.v != null) ? ' t="str"' : '';
        const vTag = cell.v != null ? `<v>${isNumVal ? cell.v : xmlEsc(cell.v)}</v>` : '';
        return `<c r="${ref}"${styleAttr}${typeAttr}><f>${xmlEsc(cell.f)}</f>${vTag}</c>`;
      }
      if (typeof cell.v === 'number' && isFinite(cell.v)) {
        return `<c r="${ref}"${styleAttr}><v>${cell.v}</v></c>`;
      }
      return `<c r="${ref}"${styleAttr} t="inlineStr"><is><t xml:space="preserve">${xmlEsc(cell.v == null ? '' : cell.v)}</t></is></c>`;
    }
    if (typeof cell === 'number' && isFinite(cell)) {
      return `<c r="${ref}" s="${S.INT}"><v>${cell}</v></c>`;
    }
    return `<c r="${ref}" s="${S.TXT}" t="inlineStr"><is><t xml:space="preserve">${xmlEsc(cell)}</t></is></c>`;
  }

  function buildWorksheetXml(sheet) {
    const colsXml = (sheet.colWidths && sheet.colWidths.length)
      ? `<cols>${sheet.colWidths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>`
      : '';

    const rowsXml = (sheet.rows || []).map((row, idx) => {
      const rNum = idx + 1;
      const ht = (sheet.rowHeights && sheet.rowHeights[rNum]) ? ` ht="${sheet.rowHeights[rNum]}" customHeight="1"` : '';
      const cells = (row || []).map((c, ci) => cellXml(ci + 1, rNum, c)).join('');
      return `<row r="${rNum}"${ht}>${cells}</row>`;
    }).join('');

    const mergesXml = (sheet.merges && sheet.merges.length)
      ? `<mergeCells count="${sheet.merges.length}">${sheet.merges.map(m => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>`
      : '';

    const freezeXml = sheet.freezeRow
      ? `<sheetViews><sheetView workbookViewId="0"><pane ySplit="${sheet.freezeRow}" topLeftCell="A${sheet.freezeRow + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>`
      : `<sheetViews><sheetView workbookViewId="0"/></sheetViews>`;

    const drawingXml = sheet.hasDrawing ? `<drawing r:id="rId1"/>` : '';

    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  ${freezeXml}
  ${colsXml}
  <sheetData>${rowsXml}</sheetData>
  ${mergesXml}
  ${drawingXml}
</worksheet>`;
  }

  // Build native Excel Bar/Line chart XML referencing a sheet range
  function buildChartXml({ type = 'bar', title, catFormula, valFormula, seriesName, colorHex = '4A2C1D' }) {
    const plotXml = type === 'line'
      ? `<c:lineChart>
          <c:grouping val="standard"/>
          <c:ser>
            <c:idx val="0"/><c:order val="0"/>
            <c:tx><c:v>${xmlEsc(seriesName)}</c:v></c:tx>
            <c:spPr><a:ln w="28575"><a:solidFill><a:srgbClr val="${colorHex}"/></a:solidFill></a:ln></c:spPr>
            <c:marker><c:symbol val="circle"/><c:size val="6"/></c:marker>
            <c:cat><c:strRef><c:f>${xmlEsc(catFormula)}</c:f></c:strRef></c:cat>
            <c:val><c:numRef><c:f>${xmlEsc(valFormula)}</c:f></c:numRef></c:val>
          </c:ser>
          <c:axId val="11"/><c:axId val="22"/>
        </c:lineChart>`
      : `<c:barChart>
          <c:barDir val="col"/><c:grouping val="clustered"/>
          <c:ser>
            <c:idx val="0"/><c:order val="0"/>
            <c:tx><c:v>${xmlEsc(seriesName)}</c:v></c:tx>
            <c:spPr><a:solidFill><a:srgbClr val="${colorHex}"/></a:solidFill></c:spPr>
            <c:cat><c:strRef><c:f>${xmlEsc(catFormula)}</c:f></c:strRef></c:cat>
            <c:val><c:numRef><c:f>${xmlEsc(valFormula)}</c:f></c:numRef></c:val>
          </c:ser>
          <c:axId val="11"/><c:axId val="22"/>
        </c:barChart>`;

    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<c:chartSpace xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart"
              xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
              xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <c:lang val="id-ID"/>
  <c:chart>
    <c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="id-ID" sz="1200" b="1"><a:solidFill><a:srgbClr val="4A2C1D"/></a:solidFill></a:rPr><a:t>${xmlEsc(title)}</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title>
    <c:plotArea>
      <c:layout/>
      ${plotXml}
      <c:catAx>
        <c:axId val="11"/>
        <c:scaling><c:orientation val="minMax"/></c:scaling>
        <c:delete val="0"/><c:axPos val="b"/>
        <c:tickLblPos val="nextTo"/>
        <c:crossAx val="22"/><c:crosses val="autoZero"/>
      </c:catAx>
      <c:valAx>
        <c:axId val="22"/>
        <c:scaling><c:orientation val="minMax"/></c:scaling>
        <c:delete val="0"/><c:axPos val="l"/>
        <c:majorGridlines/>
        <c:numFmt formatCode="&quot;Rp &quot;#,##0" sourceLinked="0"/>
        <c:tickLblPos val="nextTo"/>
        <c:crossAx val="11"/><c:crosses val="autoZero"/>
      </c:valAx>
    </c:plotArea>
    <c:legend><c:legendPos val="b"/><c:overlay val="0"/></c:legend>
    <c:plotVisOnly val="1"/>
  </c:chart>
</c:chartSpace>`;
  }

  function buildDrawingXml(charts) {
    const anchors = charts.map((ch, idx) => `
      <xdr:twoCellAnchor>
        <xdr:from><xdr:col>${ch.fromCol}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${ch.fromRow}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from>
        <xdr:to><xdr:col>${ch.toCol}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${ch.toRow}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to>
        <xdr:graphicFrame macro="">
          <xdr:nvGraphicFramePr>
            <xdr:cNvPr id="${idx + 2}" name="Chart ${idx + 1}"/>
            <xdr:cNvGraphicFramePr/>
          </xdr:nvGraphicFramePr>
          <xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm>
          <a:graphic>
            <a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart">
              <c:chart xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" r:id="rId${idx + 1}"/>
            </a:graphicData>
          </a:graphic>
        </xdr:graphicFrame>
        <xdr:clientData/>
      </xdr:twoCellAnchor>`).join('');

    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing"
          xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
  ${anchors}
</xdr:wsDr>`;
  }

  // Build & download a real multi-sheet .xlsx file
  function buildXlsxBlob(sheets, charts = []) {
    const cleanSheets = sheets.map(sh => ({ ...sh, name: safeSheetName(sh.name) }));
    const hasCharts = charts.length > 0 && cleanSheets.length > 0;
    if (hasCharts) cleanSheets[0].hasDrawing = true;

    const files = [];

    // [Content_Types].xml
    const sheetOverrides = cleanSheets.map((_, i) =>
      `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
    ).join('');
    const chartOverrides = hasCharts
      ? `<Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>`
        + charts.map((_, i) => `<Override PartName="/xl/charts/chart${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>`).join('')
      : '';

    files.push({
      name: '[Content_Types].xml',
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  ${sheetOverrides}${chartOverrides}
</Types>`
    });

    files.push({
      name: '_rels/.rels',
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`
    });

    files.push({
      name: 'xl/workbook.xml',
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    ${cleanSheets.map((sh, i) => `<sheet name="${xmlEsc(sh.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}
  </sheets>
</workbook>`
    });

    const wbRels = cleanSheets.map((_, i) =>
      `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`
    ).join('') + `<Relationship Id="rId${cleanSheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>`;

    files.push({
      name: 'xl/_rels/workbook.xml.rels',
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${wbRels}</Relationships>`
    });

    files.push({ name: 'xl/styles.xml', data: buildStylesXml() });

    cleanSheets.forEach((sh, i) => {
      files.push({ name: `xl/worksheets/sheet${i + 1}.xml`, data: buildWorksheetXml(sh) });
    });

    if (hasCharts) {
      files.push({
        name: 'xl/worksheets/_rels/sheet1.xml.rels',
        data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing1.xml"/>
</Relationships>`
      });
      files.push({ name: 'xl/drawings/drawing1.xml', data: buildDrawingXml(charts) });
      files.push({
        name: 'xl/drawings/_rels/drawing1.xml.rels',
        data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${charts.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/chart" Target="../charts/chart${i + 1}.xml"/>`).join('')}
</Relationships>`
      });
      charts.forEach((ch, i) => {
        files.push({ name: `xl/charts/chart${i + 1}.xml`, data: buildChartXml(ch) });
      });
    }

    return CC.Zip.buildZipBlob(files, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  }

  // Helper to build a standard styled table worksheet
  function makeTableSheet({ name, title, subtitle, headers, colWidths, rows, summaryRow = null, formats = [] }) {
    const colCount = Math.max(1, headers.length);
    const lastCol = colLetter(colCount);
    const sheetRows = [];
    const merges = [`A1:${lastCol}1`, `A2:${lastCol}2`];
    const rowHeights = { 1: 30, 2: 20, 4: 26 };

    const titleRow = [{ v: title, s: S.TITLE }];
    const subRow = [{ v: subtitle, s: S.SUBTITLE }];
    for (let i = 1; i < colCount; i++) {
      titleRow.push({ v: '', s: S.TITLE });
      subRow.push({ v: '', s: S.SUBTITLE });
    }
    sheetRows.push(titleRow, subRow, []);
    sheetRows.push(headers.map(h => ({ v: h, s: S.TH })));

    rows.forEach((r, ri) => {
      const alt = ri % 2 === 1;
      sheetRows.push(r.map((cell, ci) => {
        if (cell && typeof cell === 'object' && !Array.isArray(cell)) {
          return cell;
        }
        const fmt = formats[ci] || 'txt';
        if (fmt === 'cur') return { v: Number(cell) || 0, s: alt ? S.CUR_ALT : S.CUR };
        if (fmt === 'int') return { v: Number(cell) || 0, s: alt ? S.INT_ALT : S.INT };
        if (fmt === 'dec') return { v: Number(cell) || 0, s: alt ? S.DEC_ALT : S.DEC };
        if (fmt === 'pct') return { v: Number(cell) || 0, s: alt ? S.PCT_ALT : S.PCT };
        if (fmt === 'center') return { v: cell == null ? '' : String(cell), s: alt ? S.TXT_CENTER_ALT : S.TXT_CENTER };
        return { v: cell == null ? '' : String(cell), s: alt ? S.TXT_ALT : S.TXT };
      }));
    });

    if (summaryRow) {
      rowHeights[sheetRows.length + 1] = 24;
      sheetRows.push(summaryRow);
    }

    return { name, colWidths, rows: sheetRows, merges, rowHeights, freezeRow: 4 };
  }

  // ---------------- DOMAIN SHEET BUILDERS ----------------
  function buildSalesSheet(txItems, subtitle) {
    const startR = 5;
    const rows = txItems.map((it, idx) => {
      const r = startR + idx;
      const alt = idx % 2 === 1;
      return [
        it.date,
        it.invoiceNo,
        it.productName,
        Number(it.qty) || 0,
        Number(it.unitPrice) || 0,
        { f: `D${r}*E${r}`, v: (Number(it.qty) || 0) * (Number(it.unitPrice) || 0), s: alt ? S.CUR_ALT : S.CUR }
      ];
    });
    const endR = Math.max(startR, startR + rows.length - 1);
    const totalQty = sum(txItems, i => i.qty);
    const totalAmt = sum(txItems, i => i.subtotal);
    const summary = rows.length ? [
      { v: 'TOTAL PENJUALAN', s: S.SUM_TXT },
      { v: '', s: S.SUM_TXT },
      { v: `${rows.length} baris item`, s: S.SUM_TXT },
      { f: `SUM(D${startR}:D${endR})`, v: totalQty, s: S.SUM_INT },
      { v: '', s: S.SUM_TXT },
      { f: `SUM(F${startR}:F${endR})`, v: totalAmt, s: S.SUM_CUR }
    ] : null;
    return makeTableSheet({
      name: 'Data Penjualan',
      title: 'COZY COFFEE — DATA PENJUALAN (DETAIL ITEM)',
      subtitle,
      headers: ['Tanggal', 'No. Transaksi', 'Nama Produk', 'Jumlah', 'Harga Satuan', 'Subtotal'],
      colWidths: [14, 20, 28, 12, 16, 18],
      formats: ['center', 'txt', 'txt', 'int', 'cur', 'cur'],
      rows,
      summaryRow: summary
    });
  }

  function buildIncomesSheet(incomes, subtitle) {
    const startR = 5;
    const rows = incomes.map((i, idx) => [
      i.date,
      CC.getMonthKey(i.date),
      i.invoiceNo,
      i.productSummary,
      Number(i.totalQty) || 0,
      i.paymentMethod,
      i.cashierName || '-',
      Number(i.amount) || 0
    ]);
    const endR = Math.max(startR, startR + rows.length - 1);
    const totQty = sum(incomes, i => i.totalQty);
    const totAmt = sum(incomes, i => i.amount);
    const summary = rows.length ? [
      { v: 'TOTAL PEMASUKAN', s: S.SUM_TXT },
      { v: '', s: S.SUM_TXT },
      { v: `${rows.length} trx`, s: S.SUM_TXT },
      { v: '', s: S.SUM_TXT },
      { f: `SUM(E${startR}:E${endR})`, v: totQty, s: S.SUM_INT },
      { v: '', s: S.SUM_TXT },
      { v: '', s: S.SUM_TXT },
      { f: `SUM(H${startR}:H${endR})`, v: totAmt, s: S.SUM_CUR }
    ] : null;
    return makeTableSheet({
      name: 'Data Pemasukan',
      title: 'COZY COFFEE — DATA PEMASUKAN PENJUALAN',
      subtitle,
      headers: ['Tanggal', 'Bulan', 'No. Transaksi', 'Daftar Produk', 'Jml Item', 'Metode', 'Kasir', 'Total Pembayaran'],
      colWidths: [14, 11, 20, 34, 11, 12, 18, 19],
      formats: ['center', 'center', 'txt', 'txt', 'int', 'center', 'txt', 'cur'],
      rows,
      summaryRow: summary
    });
  }

  function buildExpensesSheet(expenses, subtitle) {
    const startR = 5;
    const rows = expenses.map(e => [
      e.date,
      CC.getMonthKey(e.date),
      e.title,
      e.category,
      e.note || '-',
      Number(e.amount) || 0
    ]);
    const endR = Math.max(startR, startR + rows.length - 1);
    const totAmt = sum(expenses, e => e.amount);
    const sheet = makeTableSheet({
      name: 'Data Pengeluaran',
      title: 'COZY COFFEE — DATA PENGELUARAN OPERASIONAL',
      subtitle,
      headers: ['Tanggal', 'Bulan', 'Nama Pengeluaran', 'Kategori', 'Keterangan', 'Nominal'],
      colWidths: [14, 11, 30, 24, 30, 18],
      formats: ['center', 'center', 'txt', 'txt', 'txt', 'cur'],
      rows,
      summaryRow: rows.length ? [
        { v: 'TOTAL PENGELUARAN', s: S.SUM_TXT },
        { v: '', s: S.SUM_TXT },
        { v: `${rows.length} catatan`, s: S.SUM_TXT },
        { v: '', s: S.SUM_TXT },
        { v: '', s: S.SUM_TXT },
        { f: `SUM(F${startR}:F${endR})`, v: totAmt, s: S.SUM_CUR }
      ] : null
    });

    // Append Category Breakdown using SUMIF formulas
    if (rows.length) {
      sheet.rows.push([], [{ v: 'RINGKASAN PENGELUARAN PER KATEGORI (RUMUS SUMIF)', s: S.SECTION }, { v: '', s: S.SECTION }, { v: '', s: S.SECTION }, { v: '', s: S.SECTION }]);
      const secRow = sheet.rows.length;
      sheet.merges.push(`A${secRow}:D${secRow}`);
      sheet.rows.push([{ v: 'Kategori', s: S.TH }, { v: 'Jumlah Catatan', s: S.TH }, { v: 'Total Nominal', s: S.TH }, { v: 'Porsi (%)', s: S.TH }]);
      const catStart = sheet.rows.length + 1;
      CC.Seed.EXPENSE_CATEGORIES.forEach((cat, ci) => {
        const cr = catStart + ci;
        const alt = ci % 2 === 1;
        const cnt = expenses.filter(e => e.category === cat).length;
        const val = sum(expenses.filter(e => e.category === cat), e => e.amount);
        sheet.rows.push([
          { v: cat, s: alt ? S.TXT_ALT : S.TXT },
          { f: `COUNTIF($D$${startR}:$D$${endR},A${cr})`, v: cnt, s: alt ? S.INT_ALT : S.INT },
          { f: `SUMIF($D$${startR}:$D$${endR},A${cr},$F$${startR}:$F$${endR})`, v: val, s: alt ? S.CUR_ALT : S.CUR },
          { f: `IF(${totAmt === 0 ? 0 : `F${endR + 1}`}=0,0,C${cr}/$F$${endR + 1})`, v: totAmt > 0 ? val / totAmt : 0, s: alt ? S.PCT_ALT : S.PCT }
        ]);
      });
    }
    return sheet;
  }

  function buildProfitLossSheet(incomes, expenses, subtitle, hasRefsToInExp = true) {
    const map = {};
    incomes.forEach(i => {
      const k = i.date;
      map[k] = map[k] || { date: k, inc: 0, exp: 0, cnt: 0 };
      map[k].inc += Number(i.amount) || 0;
      map[k].cnt += 1;
    });
    expenses.forEach(e => {
      const k = e.date;
      map[k] = map[k] || { date: k, inc: 0, exp: 0, cnt: 0 };
      map[k].exp += Number(e.amount) || 0;
    });
    const list = Object.values(map).sort((a, b) => a.date.localeCompare(b.date));
    const incMaxR = Math.max(5, 4 + incomes.length);
    const expMaxR = Math.max(5, 4 + expenses.length);

    const startR = 5;
    const rows = list.map((item, idx) => {
      const r = startR + idx;
      const alt = idx % 2 === 1;
      const net = item.inc - item.exp;
      const margin = item.inc > 0 ? net / item.inc : 0;
      return [
        item.date,
        hasRefsToInExp
          ? { f: `COUNTIF('Data Pemasukan'!$A$5:$A$${incMaxR},A${r})`, v: item.cnt, s: alt ? S.INT_ALT : S.INT }
          : item.cnt,
        hasRefsToInExp
          ? { f: `SUMIF('Data Pemasukan'!$A$5:$A$${incMaxR},A${r},'Data Pemasukan'!$H$5:$H$${incMaxR})`, v: item.inc, s: alt ? S.CUR_ALT : S.CUR }
          : item.inc,
        hasRefsToInExp
          ? { f: `SUMIF('Data Pengeluaran'!$A$5:$A$${expMaxR},A${r},'Data Pengeluaran'!$F$5:$F$${expMaxR})`, v: item.exp, s: alt ? S.CUR_ALT : S.CUR }
          : item.exp,
        { f: `C${r}-D${r}`, v: net, s: alt ? S.CUR_ALT : S.CUR },
        { f: `IF(C${r}=0,0,E${r}/C${r})`, v: margin, s: alt ? S.PCT_ALT : S.PCT },
        { f: `IF(E${r}>=0,"Laba","Rugi")`, v: net >= 0 ? 'Laba' : 'Rugi', s: net >= 0 ? S.OK : S.DANGER }
      ];
    });

    const endR = Math.max(startR, startR + rows.length - 1);
    const totInc = sum(list, x => x.inc);
    const totExp = sum(list, x => x.exp);
    const totNet = totInc - totExp;
    const totCnt = sum(list, x => x.cnt);

    return makeTableSheet({
      name: 'Laporan Keuntungan',
      title: 'COZY COFFEE — LAPORAN KEUNTUNGAN & KERUGIAN',
      subtitle: `${subtitle} | Rumus: Pendapatan Bersih = Total Pemasukan − Total Pengeluaran`,
      headers: ['Tanggal', 'Jml Transaksi', 'Total Pemasukan', 'Total Pengeluaran', 'Pendapatan Bersih', 'Margin (%)', 'Status'],
      colWidths: [14, 14, 19, 19, 20, 13, 12],
      formats: ['center', 'int', 'cur', 'cur', 'cur', 'pct', 'center'],
      rows,
      summaryRow: rows.length ? [
        { v: 'TOTAL PERIODE', s: S.SUM_TXT },
        { f: `SUM(B${startR}:B${endR})`, v: totCnt, s: S.SUM_INT },
        { f: `SUM(C${startR}:C${endR})`, v: totInc, s: S.SUM_CUR },
        { f: `SUM(D${startR}:D${endR})`, v: totExp, s: S.SUM_CUR },
        { f: `C${endR + 1}-D${endR + 1}`, v: totNet, s: S.SUM_CUR },
        { f: `IF(C${endR + 1}=0,0,E${endR + 1}/C${endR + 1})`, v: totInc > 0 ? totNet / totInc : 0, s: S.SUM_PCT },
        { f: `IF(E${endR + 1}>=0,"Laba","Rugi")`, v: totNet >= 0 ? 'Laba' : 'Rugi', s: totNet >= 0 ? S.OK : S.DANGER }
      ] : null
    });
  }

  function buildProductsSheet(products, categories, recipes, subtitle) {
    const catMap = {};
    categories.forEach(c => { catMap[c.id] = c.name; });
    const rows = products.map(p => [
      p.id,
      p.name,
      catMap[p.categoryId] || 'Umum',
      Number(p.price) || 0,
      p.available ? 'Tersedia' : 'Tidak Tersedia',
      recipes.filter(r => r.productId === p.id).length,
      p.description || ''
    ]);
    return makeTableSheet({
      name: 'Data Produk',
      title: 'COZY COFFEE — DATA PRODUK & HARGA JUAL',
      subtitle,
      headers: ['ID Produk', 'Nama Produk', 'Kategori', 'Harga Jual', 'Status', 'Jml Bahan Resep', 'Deskripsi'],
      colWidths: [18, 28, 16, 16, 16, 15, 38],
      formats: ['txt', 'txt', 'center', 'cur', 'center', 'int', 'txt'],
      rows
    });
  }

  function buildCategoriesSheet(categories, products, subtitle) {
    const rows = categories.map(c => [
      c.id,
      c.name,
      products.filter(p => p.categoryId === c.id).length
    ]);
    return makeTableSheet({
      name: 'Data Kategori',
      title: 'COZY COFFEE — DATA KATEGORI PRODUK',
      subtitle,
      headers: ['ID Kategori', 'Nama Kategori', 'Jumlah Produk'],
      colWidths: [20, 26, 16],
      formats: ['txt', 'txt', 'int'],
      rows
    });
  }

  function buildIngredientsSheet(ingredients, subtitle) {
    const startR = 5;
    const rows = ingredients.map((ing, idx) => {
      const r = startR + idx;
      const st = CC.getStockStatus(ing.stock, ing.minStock);
      const badge = st.key === 'empty' ? S.DANGER : (st.key === 'low' ? S.WARN : S.OK);
      return [
        ing.id,
        ing.name,
        Number(ing.stock) || 0,
        ing.unit,
        Number(ing.minStock) || 0,
        { f: `IF(C${r}<=0,"Habis",IF(C${r}<=E${r},"Hampir Habis","Tersedia"))`, v: st.label, s: badge },
        ing.updatedAt ? CC.formatDateTimeID(ing.updatedAt) : '-'
      ];
    });
    return makeTableSheet({
      name: 'Data Stok Bahan Baku',
      title: 'COZY COFFEE — DATA STOK BAHAN BAKU',
      subtitle,
      headers: ['ID Bahan', 'Nama Bahan Baku', 'Stok Saat Ini', 'Satuan', 'Stok Minimum', 'Status Stok', 'Terakhir Diperbarui'],
      colWidths: [18, 28, 16, 12, 15, 16, 22],
      formats: ['txt', 'txt', 'dec', 'center', 'dec', 'center', 'center'],
      rows
    });
  }

  function buildStockMovementsSheet(movements, subtitle) {
    const rows = movements
      .slice()
      .sort((a, b) => (b.createdAt || b.date).localeCompare(a.createdAt || a.date))
      .map(m => [
        m.date,
        m.ingredientName,
        m.type === 'masuk' ? 'Masuk' : 'Keluar',
        m.source || 'manual',
        Number(m.qty) || 0,
        m.unit,
        Number(m.stockBefore) || 0,
        Number(m.stockAfter) || 0,
        m.referenceNo || '-',
        m.userName || '-',
        m.note || '-'
      ]);
    return makeTableSheet({
      name: 'Riwayat Stok',
      title: 'COZY COFFEE — RIWAYAT STOK MASUK & KELUAR',
      subtitle,
      headers: ['Tanggal', 'Nama Bahan Baku', 'Tipe', 'Sumber', 'Jumlah', 'Satuan', 'Sebelum', 'Sesudah', 'Referensi', 'Oleh', 'Keterangan'],
      colWidths: [14, 24, 11, 13, 12, 10, 12, 12, 15, 16, 30],
      formats: ['center', 'txt', 'center', 'center', 'dec', 'center', 'dec', 'dec', 'center', 'txt', 'txt'],
      rows
    });
  }

  function buildRecipesSheet(recipes, products, ingredients, subtitle) {
    const pMap = {};
    products.forEach(p => { pMap[p.id] = p.name; });
    const iMap = {};
    ingredients.forEach(i => { iMap[i.id] = i.name; });
    const rows = recipes.map(r => [
      r.productId,
      pMap[r.productId] || '-',
      r.ingredientId,
      iMap[r.ingredientId] || '-',
      Number(r.amount) || 0,
      r.unit
    ]);
    return makeTableSheet({
      name: 'Resep Produk',
      title: 'COZY COFFEE — RESEP BAHAN BAKU PRODUK',
      subtitle,
      headers: ['ID Produk', 'Nama Produk', 'ID Bahan', 'Nama Bahan Baku', 'Takaran', 'Satuan'],
      colWidths: [18, 26, 18, 26, 12, 12],
      formats: ['txt', 'txt', 'txt', 'txt', 'dec', 'center'],
      rows
    });
  }

  function buildTransactionsSheet(transactions, subtitle) {
    const startR = 5;
    const rows = transactions
      .slice()
      .sort((a, b) => (b.createdAt || b.date).localeCompare(a.createdAt || a.date))
      .map(t => [
        t.invoiceNo,
        t.date,
        CC.formatDateTimeID(t.createdAt),
        t.cashierName || '-',
        t.productSummary || '-',
        Number(t.itemCount) || 0,
        Number(t.subtotal) || 0,
        Number(t.discountAmount) || 0,
        Number(t.total) || 0,
        t.paymentMethod,
        Number(t.cashPaid) || 0,
        Number(t.changeAmount) || 0,
        t.status || 'Selesai'
      ]);
    const endR = Math.max(startR, startR + rows.length - 1);
    return makeTableSheet({
      name: 'Riwayat Transaksi',
      title: 'COZY COFFEE — RIWAYAT TRANSAKSI PENJUALAN',
      subtitle,
      headers: ['No. Transaksi', 'Tanggal', 'Waktu Lengkap', 'Kasir', 'Daftar Produk', 'Jml Item', 'Subtotal', 'Diskon', 'Total Bayar', 'Metode', 'Uang Dibayar', 'Kembalian', 'Status'],
      colWidths: [19, 13, 21, 17, 34, 10, 15, 13, 16, 11, 15, 14, 11],
      formats: ['txt', 'center', 'center', 'txt', 'txt', 'int', 'cur', 'cur', 'cur', 'center', 'cur', 'cur', 'center'],
      rows,
      summaryRow: rows.length ? [
        { v: 'TOTAL', s: S.SUM_TXT },
        { v: `${rows.length} trx`, s: S.SUM_TXT },
        { v: '', s: S.SUM_TXT }, { v: '', s: S.SUM_TXT }, { v: '', s: S.SUM_TXT },
        { f: `SUM(F${startR}:F${endR})`, v: sum(transactions, t => t.itemCount), s: S.SUM_INT },
        { f: `SUM(G${startR}:G${endR})`, v: sum(transactions, t => t.subtotal), s: S.SUM_CUR },
        { f: `SUM(H${startR}:H${endR})`, v: sum(transactions, t => t.discountAmount), s: S.SUM_CUR },
        { f: `SUM(I${startR}:I${endR})`, v: sum(transactions, t => t.total), s: S.SUM_CUR },
        { v: '', s: S.SUM_TXT }, { v: '', s: S.SUM_TXT }, { v: '', s: S.SUM_TXT }, { v: '', s: S.SUM_TXT }
      ] : null
    });
  }

  function buildUsersSheet(users, subtitle) {
    // Password hash & salt are intentionally excluded for security
    const rows = users.map(u => [
      u.id,
      u.name,
      u.username,
      u.role === 'admin' ? 'Admin' : 'Kasir',
      u.active !== false ? 'Aktif' : 'Nonaktif',
      u.createdAt ? CC.formatDateID(u.createdAt) : '-'
    ]);
    return makeTableSheet({
      name: 'Data Pengguna',
      title: 'COZY COFFEE — DATA PENGGUNA & KASIR',
      subtitle: `${subtitle} | Catatan keamanan: password tidak diekspor`,
      headers: ['ID Pengguna', 'Nama Lengkap', 'Username', 'Hak Akses', 'Status', 'Tanggal Dibuat'],
      colWidths: [18, 26, 18, 14, 13, 18],
      formats: ['txt', 'txt', 'txt', 'center', 'center', 'center'],
      rows
    });
  }

  // Dashboard Keuangan Sheet with live Excel SUM / SUMIF / SUMIFS / COUNTIF formulas & 3 native charts
  function buildDashboardSheet({ incomes, expenses, ingredients, hasStockSheet = true }) {
    const today = CC.getTodayISO();
    const curMonth = CC.getMonthKey(today);
    const incEndR = Math.max(5, 4 + incomes.length);
    const expEndR = Math.max(5, 4 + expenses.length);
    const ingEndR = Math.max(5, 4 + ingredients.length);

    const incToday = sum(incomes.filter(i => i.date === today), i => i.amount);
    const expToday = sum(expenses.filter(e => e.date === today), e => e.amount);
    const netToday = incToday - expToday;
    const incMonth = sum(incomes.filter(i => CC.getMonthKey(i.date) === curMonth), i => i.amount);
    const expMonth = sum(expenses.filter(e => CC.getMonthKey(e.date) === curMonth), e => e.amount);
    const netMonth = incMonth - expMonth;

    const okCnt = ingredients.filter(i => CC.getStockStatus(i.stock, i.minStock).key === 'ok').length;
    const lowCnt = ingredients.filter(i => CC.getStockStatus(i.stock, i.minStock).key === 'low').length;
    const emptyCnt = ingredients.filter(i => CC.getStockStatus(i.stock, i.minStock).key === 'empty').length;

    const rows = [
      [{ v: 'COZY COFFEE — DASHBOARD KEUANGAN OTOMATIS', s: S.TITLE }, { v: '', s: S.TITLE }, { v: '', s: S.TITLE }, { v: '', s: S.TITLE }, { v: '', s: S.TITLE }, { v: '', s: S.TITLE }],
      [{ v: `Tanggal Referensi: ${CC.formatDateID(today)} | Bulan Aktif: ${curMonth} | Semua angka dihitung otomatis dengan rumus Excel`, s: S.SUBTITLE }, { v: '', s: S.SUBTITLE }, { v: '', s: S.SUBTITLE }, { v: '', s: S.SUBTITLE }, { v: '', s: S.SUBTITLE }, { v: '', s: S.SUBTITLE }],
      [],
      // Row 4: Section Harian
      [{ v: 'RINGKASAN HARI INI', s: S.SECTION }, { v: '', s: S.SECTION }, { v: '', s: S.SECTION }, { v: 'RINGKASAN BULAN INI', s: S.SECTION }, { v: '', s: S.SECTION }, { v: '', s: S.SECTION }],
      // Row 5: Labels
      [{ v: 'Pemasukan Harian', s: S.KPI_LBL }, { v: 'Pengeluaran Harian', s: S.KPI_LBL }, { v: 'Keuntungan Harian', s: S.KPI_LBL }, { v: 'Pemasukan Bulanan', s: S.KPI_LBL }, { v: 'Pengeluaran Bulanan', s: S.KPI_LBL }, { v: 'Keuntungan Bulanan', s: S.KPI_LBL }],
      // Row 6: Dynamic Formula Values
      [
        { f: `SUMIF('Data Pemasukan'!$A$5:$A$${incEndR},"${today}",'Data Pemasukan'!$H$5:$H$${incEndR})`, v: incToday, s: S.KPI_CUR },
        { f: `SUMIF('Data Pengeluaran'!$A$5:$A$${expEndR},"${today}",'Data Pengeluaran'!$F$5:$F$${expEndR})`, v: expToday, s: S.KPI_CUR },
        { f: 'A6-B6', v: netToday, s: S.KPI_CUR },
        { f: `SUMIF('Data Pemasukan'!$B$5:$B$${incEndR},"${curMonth}",'Data Pemasukan'!$H$5:$H$${incEndR})`, v: incMonth, s: S.KPI_CUR },
        { f: `SUMIF('Data Pengeluaran'!$B$5:$B$${expEndR},"${curMonth}",'Data Pengeluaran'!$F$5:$F$${expEndR})`, v: expMonth, s: S.KPI_CUR },
        { f: 'D6-E6', v: netMonth, s: S.KPI_CUR }
      ],
      [],
      // Row 8: Section Stok & KPI Total
      [{ v: 'RINGKASAN STOK BAHAN BAKU', s: S.SECTION }, { v: '', s: S.SECTION }, { v: '', s: S.SECTION }, { v: '', s: S.SECTION }, { v: 'TOTAL KESELURUHAN', s: S.SECTION }, { v: '', s: S.SECTION }],
      // Row 9
      [{ v: 'Total Bahan Baku', s: S.KPI_LBL }, { v: 'Tersedia', s: S.KPI_LBL }, { v: 'Hampir Habis', s: S.KPI_LBL }, { v: 'Habis', s: S.KPI_LBL }, { v: 'Total Pemasukan', s: S.KPI_LBL }, { v: 'Total Keuntungan', s: S.KPI_LBL }],
      // Row 10
      [
        hasStockSheet ? { f: `COUNTA('Data Stok Bahan Baku'!$B$5:$B$${ingEndR})`, v: ingredients.length, s: S.KPI_INT } : { v: ingredients.length, s: S.KPI_INT },
        hasStockSheet ? { f: `COUNTIF('Data Stok Bahan Baku'!$F$5:$F$${ingEndR},"Tersedia")`, v: okCnt, s: S.KPI_INT } : { v: okCnt, s: S.KPI_INT },
        hasStockSheet ? { f: `COUNTIF('Data Stok Bahan Baku'!$F$5:$F$${ingEndR},"Hampir Habis")`, v: lowCnt, s: S.KPI_INT } : { v: lowCnt, s: S.KPI_INT },
        hasStockSheet ? { f: `COUNTIF('Data Stok Bahan Baku'!$F$5:$F$${ingEndR},"Habis")`, v: emptyCnt, s: S.KPI_INT } : { v: emptyCnt, s: S.KPI_INT },
        { f: `SUM('Data Pemasukan'!$H$5:$H$${incEndR})`, v: sum(incomes, i => i.amount), s: S.KPI_CUR },
        { f: `SUM('Data Pemasukan'!$H$5:$H$${incEndR})-SUM('Data Pengeluaran'!$F$5:$F$${expEndR})`, v: sum(incomes, i => i.amount) - sum(expenses, e => e.amount), s: S.KPI_CUR }
      ],
      [],
      // Row 12: Monthly Summary Table (Source for Excel Native Charts!)
      [{ v: 'TREN PENJUALAN, PENGELUARAN & KEUNTUNGAN (6 BULAN TERAKHIR)', s: S.SECTION }, { v: '', s: S.SECTION }, { v: '', s: S.SECTION }, { v: '', s: S.SECTION }, { v: '', s: S.SECTION }, { v: '', s: S.SECTION }],
      // Row 13: Headers
      [{ v: 'Kode Bulan', s: S.TH }, { v: 'Periode', s: S.TH }, { v: 'Penjualan (Pemasukan)', s: S.TH }, { v: 'Pengeluaran', s: S.TH }, { v: 'Keuntungan Bersih', s: S.TH }, { v: 'Margin (%)', s: S.TH }]
    ];

    const mStart = 14;
    for (let m = 5; m >= 0; m--) {
      const mk = CC.shiftMonthKey(curMonth, -m);
      const idx = 5 - m;
      const r = mStart + idx;
      const alt = idx % 2 === 1;
      const mi = sum(incomes.filter(i => CC.getMonthKey(i.date) === mk), i => i.amount);
      const me = sum(expenses.filter(e => CC.getMonthKey(e.date) === mk), e => e.amount);
      const mn = mi - me;
      rows.push([
        { v: mk, s: alt ? S.TXT_CENTER_ALT : S.TXT_CENTER },
        { v: CC.getMonthLabelID(mk, true), s: alt ? S.TXT_CENTER_ALT : S.TXT_CENTER },
        { f: `SUMIFS('Data Pemasukan'!$H$5:$H$${incEndR},'Data Pemasukan'!$B$5:$B$${incEndR},A${r})`, v: mi, s: alt ? S.CUR_ALT : S.CUR },
        { f: `SUMIFS('Data Pengeluaran'!$F$5:$F$${expEndR},'Data Pengeluaran'!$B$5:$B$${expEndR},A${r})`, v: me, s: alt ? S.CUR_ALT : S.CUR },
        { f: `C${r}-D${r}`, v: mn, s: alt ? S.CUR_ALT : S.CUR },
        { f: `IF(C${r}=0,0,E${r}/C${r})`, v: mi > 0 ? mn / mi : 0, s: alt ? S.PCT_ALT : S.PCT }
      ]);
    }

    // Row 20: Total Row
    rows.push([
      { v: 'TOTAL', s: S.SUM_TXT },
      { v: '6 Bulan', s: S.SUM_TXT },
      { f: 'SUM(C14:C19)', v: sum(rows.slice(13, 19), r => r[2].v), s: S.SUM_CUR },
      { f: 'SUM(D14:D19)', v: sum(rows.slice(13, 19), r => r[3].v), s: S.SUM_CUR },
      { f: 'C20-D20', v: sum(rows.slice(13, 19), r => r[4].v), s: S.SUM_CUR },
      { f: 'IF(C20=0,0,E20/C20)', v: 0, s: S.SUM_PCT }
    ]);
    rows[19][5].v = rows[19][2].v > 0 ? rows[19][4].v / rows[19][2].v : 0;

    const merges = ['A1:F1', 'A2:F2', 'A4:C4', 'D4:F4', 'A8:D8', 'E8:F8', 'A12:F12'];
    const charts = [
      {
        type: 'bar', title: 'Grafik Penjualan Bulanan', seriesName: 'Penjualan',
        catFormula: "'Dashboard Keuangan'!$B$14:$B$19", valFormula: "'Dashboard Keuangan'!$C$14:$C$19",
        colorHex: '4A2C1D', fromCol: 0, fromRow: 21, toCol: 3, toRow: 36
      },
      {
        type: 'bar', title: 'Grafik Pengeluaran Bulanan', seriesName: 'Pengeluaran',
        catFormula: "'Dashboard Keuangan'!$B$14:$B$19", valFormula: "'Dashboard Keuangan'!$D$14:$D$19",
        colorHex: 'C9614B', fromCol: 3, fromRow: 21, toCol: 6, toRow: 36
      },
      {
        type: 'line', title: 'Grafik Keuntungan Bersih Bulanan', seriesName: 'Keuntungan Bersih',
        catFormula: "'Dashboard Keuangan'!$B$14:$B$19", valFormula: "'Dashboard Keuangan'!$E$14:$E$19",
        colorHex: '2A7B56', fromCol: 0, fromRow: 37, toCol: 6, toRow: 52
      }
    ];

    return {
      sheet: {
        name: 'Dashboard Keuangan',
        colWidths: [20, 20, 22, 20, 22, 20],
        rows, merges,
        rowHeights: { 1: 32, 2: 20, 4: 22, 6: 30, 8: 22, 10: 30, 12: 22, 13: 26, 20: 24 },
        freezeRow: 0
      },
      charts
    };
  }

  // Filter helper by period object { mode: all|daily|weekly|monthly|range, date, month, start, end }
  function filterByPeriod(arr, period) {
    if (!period || period.mode === 'all') return arr;
    const today = CC.getTodayISO();
    const week = CC.getCurrentWeekRange();
    return arr.filter(item => {
      const d = item.date || '';
      if (period.mode === 'daily') return d === today;
      if (period.mode === 'weekly') return d >= week.start && d <= week.end;
      if (period.mode === 'monthly') return CC.getMonthKey(d) === (period.month || CC.getMonthKey(today));
      if (period.mode === 'range') return d >= period.start && d <= period.end;
      return true;
    });
  }

  function describePeriod(period) {
    if (!period || period.mode === 'all') return 'Seluruh Periode';
    if (period.mode === 'daily') return `Hari Ini (${CC.formatDateID(CC.getTodayISO())})`;
    if (period.mode === 'weekly') {
      const w = CC.getCurrentWeekRange();
      return `Minggu Ini (${CC.formatDateID(w.start, true)} - ${CC.formatDateID(w.end, true)})`;
    }
    if (period.mode === 'monthly') return CC.getMonthLabelID(period.month || CC.getMonthKey(CC.getTodayISO()));
    if (period.mode === 'range') return `${CC.formatDateID(period.start)} s/d ${CC.formatDateID(period.end)}`;
    return 'Seluruh Periode';
  }

  // ---------------- HIGH-LEVEL EXPORT FUNCTIONS ----------------
  async function exportFullWorkbook(period = { mode: 'all' }, userName = 'Admin') {
    const [users, categories, products, ingredients, recipes, movements, transactions, txItems, incomes, expenses] = await Promise.all([
      CC.DB.getAll('users'), CC.DB.getAll('categories'), CC.DB.getAll('products'),
      CC.DB.getAll('ingredients'), CC.DB.getAll('recipes'), CC.DB.getAll('stock_movements'),
      CC.DB.getAll('transactions'), CC.DB.getAll('transaction_items'), CC.DB.getAll('incomes'), CC.DB.getAll('expenses')
    ]);

    const fTx = filterByPeriod(transactions, period);
    const fTxItems = filterByPeriod(txItems, period);
    const fInc = filterByPeriod(incomes, period);
    const fExp = filterByPeriod(expenses, period);
    const fMov = filterByPeriod(movements, period);
    const pDesc = describePeriod(period);
    const sub = `Periode: ${pDesc} | Diekspor: ${CC.formatDateTimeID(new Date().toISOString())} | Oleh: ${userName}`;

    // Dashboard uses full incomes/expenses if period='all', else filtered
    const dash = buildDashboardSheet({ incomes: fInc, expenses: fExp, ingredients, hasStockSheet: true });

    const sheets = [
      dash.sheet,
      buildSalesSheet(fTxItems, sub),
      buildIncomesSheet(fInc, sub),
      buildExpensesSheet(fExp, sub),
      buildProfitLossSheet(fInc, fExp, sub, true),
      buildProductsSheet(products, categories, recipes, sub),
      buildIngredientsSheet(ingredients, sub),
      buildStockMovementsSheet(fMov, sub),
      buildRecipesSheet(recipes, products, ingredients, sub),
      buildTransactionsSheet(fTx, sub),
      buildCategoriesSheet(categories, products, sub),
      buildUsersSheet(users, sub)
    ];

    const fileName = `CozyCoffee_Database_Lengkap_${CC.getTodayISO()}.xlsx`;
    CC.triggerDownload(buildXlsxBlob(sheets, dash.charts), fileName);
    await CC.DB.logSync({
      action: 'export',
      scope: `Database Lengkap (${pDesc})`,
      fileName,
      recordCount: fTx.length + fInc.length + fExp.length + products.length + ingredients.length,
      userName,
      note: '12 worksheet termasuk Dashboard Keuangan & 3 grafik Excel'
    });
    return fileName;
  }

  async function exportFinancialWorkbook(period = { mode: 'all' }, userName = 'Admin') {
    const [incomes, expenses, txItems, ingredients] = await Promise.all([
      CC.DB.getAll('incomes'), CC.DB.getAll('expenses'), CC.DB.getAll('transaction_items'), CC.DB.getAll('ingredients')
    ]);
    const fInc = filterByPeriod(incomes, period);
    const fExp = filterByPeriod(expenses, period);
    const fItems = filterByPeriod(txItems, period);
    const pDesc = describePeriod(period);
    const sub = `Periode: ${pDesc} | Diekspor: ${CC.formatDateTimeID(new Date().toISOString())}`;

    const dash = buildDashboardSheet({ incomes: fInc, expenses: fExp, ingredients, hasStockSheet: false });
    const sheets = [
      dash.sheet,
      buildIncomesSheet(fInc, sub),
      buildExpensesSheet(fExp, sub),
      buildProfitLossSheet(fInc, fExp, sub, true),
      buildSalesSheet(fItems, sub)
    ];
    const fileName = `CozyCoffee_Laporan_Keuangan_${CC.getTodayISO()}.xlsx`;
    CC.triggerDownload(buildXlsxBlob(sheets, dash.charts), fileName);
    await CC.DB.logSync({
      action: 'export',
      scope: `Laporan Keuangan (${pDesc})`,
      fileName,
      recordCount: fInc.length + fExp.length,
      userName,
      note: '5 worksheet + Dashboard & grafik'
    });
    return fileName;
  }

  async function exportInventoryWorkbook(userName = 'Admin') {
    const [ingredients, movements, recipes, products] = await Promise.all([
      CC.DB.getAll('ingredients'), CC.DB.getAll('stock_movements'), CC.DB.getAll('recipes'), CC.DB.getAll('products')
    ]);
    const sub = `Diekspor: ${CC.formatDateTimeID(new Date().toISOString())} | Oleh: ${userName}`;
    const sheets = [
      buildIngredientsSheet(ingredients, sub),
      buildStockMovementsSheet(movements, sub),
      buildRecipesSheet(recipes, products, ingredients, sub)
    ];
    const fileName = `CozyCoffee_Data_Stok_${CC.getTodayISO()}.xlsx`;
    CC.triggerDownload(buildXlsxBlob(sheets), fileName);
    await CC.DB.logSync({
      action: 'export',
      scope: 'Data Stok & Resep',
      fileName,
      recordCount: ingredients.length + movements.length + recipes.length,
      userName
    });
    return fileName;
  }

  // Export any single database table (all 11 listed in 14.A)
  async function exportSingle(entity, { period = { mode: 'all' }, customRows = null, userName = 'Admin', restrictCashierId = null } = {}) {
    const pDesc = describePeriod(period);
    const sub = `Periode: ${pDesc} | Diekspor: ${CC.formatDateTimeID(new Date().toISOString())} | Oleh: ${userName}`;
    let sheets = [];
    let scope = '';
    let count = 0;

    if (entity === 'sales') {
      const data = filterByPeriod(await CC.DB.getAll('transaction_items'), period);
      sheets = [buildSalesSheet(data, sub)];
      scope = 'Data Transaksi Penjualan';
      count = data.length;
    } else if (entity === 'incomes') {
      const data = customRows || filterByPeriod(await CC.DB.getAll('incomes'), period);
      sheets = [buildIncomesSheet(data, sub)];
      scope = 'Data Pemasukan';
      count = data.length;
    } else if (entity === 'expenses') {
      const data = customRows || filterByPeriod(await CC.DB.getAll('expenses'), period);
      sheets = [buildExpensesSheet(data, sub)];
      scope = 'Data Pengeluaran';
      count = data.length;
    } else if (entity === 'profit_loss') {
      const [incomes, expenses] = await Promise.all([CC.DB.getAll('incomes'), CC.DB.getAll('expenses')]);
      const fInc = filterByPeriod(incomes, period);
      const fExp = filterByPeriod(expenses, period);
      sheets = [buildProfitLossSheet(fInc, fExp, sub, false), buildIncomesSheet(fInc, sub), buildExpensesSheet(fExp, sub)];
      scope = 'Laporan Keuntungan & Kerugian';
      count = fInc.length + fExp.length;
    } else if (entity === 'ingredients') {
      const data = await CC.DB.getAll('ingredients');
      sheets = [buildIngredientsSheet(data, sub)];
      scope = 'Data Stok Bahan Baku';
      count = data.length;
    } else if (entity === 'stock_movements') {
      const data = filterByPeriod(await CC.DB.getAll('stock_movements'), period);
      sheets = [buildStockMovementsSheet(data, sub)];
      scope = 'Riwayat Stok Masuk & Keluar';
      count = data.length;
    } else if (entity === 'products') {
      const [products, categories, recipes] = await Promise.all([CC.DB.getAll('products'), CC.DB.getAll('categories'), CC.DB.getAll('recipes')]);
      sheets = [buildProductsSheet(products, categories, recipes, sub)];
      scope = 'Data Produk & Harga Jual';
      count = products.length;
    } else if (entity === 'categories') {
      const [categories, products] = await Promise.all([CC.DB.getAll('categories'), CC.DB.getAll('products')]);
      sheets = [buildCategoriesSheet(categories, products, sub)];
      scope = 'Data Kategori Produk';
      count = categories.length;
    } else if (entity === 'recipes') {
      const [recipes, products, ingredients] = await Promise.all([CC.DB.getAll('recipes'), CC.DB.getAll('products'), CC.DB.getAll('ingredients')]);
      sheets = [buildRecipesSheet(recipes, products, ingredients, sub)];
      scope = 'Data Resep Bahan Baku';
      count = recipes.length;
    } else if (entity === 'users') {
      const users = await CC.DB.getAll('users');
      sheets = [buildUsersSheet(users, sub)];
      scope = 'Data Pengguna & Kasir';
      count = users.length;
    } else if (entity === 'transactions') {
      let data = customRows || filterByPeriod(await CC.DB.getAll('transactions'), period);
      if (restrictCashierId) data = data.filter(t => t.cashierId === restrictCashierId);
      sheets = [buildTransactionsSheet(data, sub)];
      scope = 'Data Riwayat Transaksi';
      count = data.length;
    } else {
      throw new Error('Jenis ekspor tidak dikenal.');
    }

    const safeScope = scope.replace(/[^a-zA-Z0-9]+/g, '_');
    const fileName = `CozyCoffee_${safeScope}_${CC.getTodayISO()}.xlsx`;
    CC.triggerDownload(buildXlsxBlob(sheets), fileName);
    await CC.DB.logSync({ action: 'export', scope, fileName, recordCount: count, userName });
    return fileName;
  }

  // ---------------- DOWNLOADABLE IMPORT TEMPLATE (.xlsx) ----------------
  async function downloadImportTemplate() {
    const sheets = [
      makeTableSheet({
        name: 'Petunjuk',
        title: 'COZY COFFEE — PANDUAN IMPORT EXCEL (.xlsx)',
        subtitle: 'Baca petunjuk ini sebelum mengunggah file ke menu Integrasi Excel',
        headers: ['Sheet Template', 'Fungsi Import', 'Aturan Kolom & Validasi'],
        colWidths: [24, 30, 62],
        rows: [
          ['Data Produk', 'Tambah / perbarui produk & harga', 'Nama Produk & Harga Jual wajib. Jika Nama/ID sudah ada, produk akan diperbarui.'],
          ['Update Harga Produk', 'Perbarui harga jual cepat', 'Cocokkan berdasarkan ID Produk atau Nama Produk. Harga harus angka > 0.'],
          ['Data Bahan Baku', 'Tambah / perbarui bahan baku', 'Satuan valid: gram, kilogram, liter, ml, atau pcs. Stok >= 0.'],
          ['Update Stok', 'Perbarui jumlah stok bahan baku', 'Otomatis mencatat riwayat perubahan stok. Stok tidak boleh negatif.'],
          ['Data Pengeluaran', 'Tambah catatan pengeluaran', 'Format tanggal: YYYY-MM-DD (mis. 2026-12-21). Duplikat otomatis dilewati.'],
          ['Data Kategori', 'Tambah kategori produk baru', 'Duplikat nama kategori otomatis dilewati. Data transaksi lama tidak pernah dihapus.']
        ]
      }),
      makeTableSheet({
        name: 'Data Produk',
        title: 'TEMPLATE IMPORT — DATA PRODUK',
        subtitle: 'Ubah baris contoh di bawah ini lalu simpan sebagai .xlsx',
        headers: ['ID Produk', 'Nama Produk', 'Kategori', 'Harga Jual', 'Status', 'Deskripsi'],
        colWidths: [18, 28, 16, 16, 16, 36],
        formats: ['txt', 'txt', 'center', 'cur', 'center', 'txt'],
        rows: [
          ['', 'Es Kopi Pandan Cozy', 'Coffee', 25000, 'Tersedia', 'Espresso house blend dengan sirup pandan wangi'],
          ['', 'Hazelnut Latte', 'Coffee', 27000, 'Tersedia', 'Espresso, susu segar dan sirup hazelnut']
        ]
      }),
      makeTableSheet({
        name: 'Update Harga Produk',
        title: 'TEMPLATE IMPORT — UPDATE HARGA PRODUK',
        subtitle: 'Isi ID Produk atau Nama Produk yang sudah ada di aplikasi',
        headers: ['ID Produk', 'Nama Produk', 'Harga Baru'],
        colWidths: [18, 28, 16],
        formats: ['txt', 'txt', 'cur'],
        rows: [
          ['prd_kopisusu', 'Es Kopi Susu Cozy', 23000],
          ['prd_americano', 'Americano', 19000]
        ]
      }),
      makeTableSheet({
        name: 'Data Bahan Baku',
        title: 'TEMPLATE IMPORT — DATA BAHAN BAKU',
        subtitle: 'Satuan yang didukung: gram, kilogram, liter, ml, pcs',
        headers: ['ID Bahan', 'Nama Bahan Baku', 'Stok Saat Ini', 'Satuan', 'Stok Minimum'],
        colWidths: [18, 28, 16, 12, 16],
        formats: ['txt', 'txt', 'dec', 'center', 'dec'],
        rows: [
          ['', 'Sirup Pandan', 750, 'ml', 200],
          ['', 'Sirup Hazelnut', 750, 'ml', 200]
        ]
      }),
      makeTableSheet({
        name: 'Update Stok',
        title: 'TEMPLATE IMPORT — UPDATE JUMLAH STOK',
        subtitle: 'Isi jumlah stok terbaru (bukan selisih). Otomatis tercatat di Riwayat Stok.',
        headers: ['ID Bahan', 'Nama Bahan Baku', 'Stok Baru', 'Keterangan'],
        colWidths: [18, 28, 16, 34],
        formats: ['txt', 'txt', 'dec', 'txt'],
        rows: [
          ['ing_matcha', 'Matcha Powder', 500, 'Restok hasil stock opname'],
          ['ing_sedotan', 'Sedotan Ramah Lingkungan', 300, 'Pembelian pack baru']
        ]
      }),
      makeTableSheet({
        name: 'Data Pengeluaran',
        title: 'TEMPLATE IMPORT — DATA PENGELUARAN',
        subtitle: 'Format Tanggal: YYYY-MM-DD | Kategori sesuai standar Cozy Coffee',
        headers: ['Tanggal', 'Nama Pengeluaran', 'Kategori', 'Nominal', 'Keterangan'],
        colWidths: [15, 30, 24, 16, 32],
        formats: ['center', 'txt', 'txt', 'cur', 'txt'],
        rows: [
          [CC.getTodayISO(), 'Beli Matcha Powder 500g', 'Pembelian bahan baku', 185000, 'Supplier teh Jepang'],
          [CC.getTodayISO(), 'Beli Sabun & Tisu Outlet', 'Biaya operasional lainnya', 45000, 'Kebutuhan harian kasir']
        ]
      }),
      makeTableSheet({
        name: 'Data Kategori',
        title: 'TEMPLATE IMPORT — DATA KATEGORI PRODUK',
        subtitle: 'Kategori baru yang belum ada akan otomatis ditambahkan',
        headers: ['Nama Kategori'],
        colWidths: [28],
        formats: ['txt'],
        rows: [['Signature Blend'], ['Pastry']]
      })
    ];
    const fileName = 'Template_Import_CozyCoffee.xlsx';
    CC.triggerDownload(buildXlsxBlob(sheets), fileName);
    return fileName;
  }

  // ---------------- NATIVE .XLSX PARSER & IMPORTER ----------------
  function parseXml(str) {
    return new DOMParser().parseFromString(str, 'application/xml');
  }

  function excelSerialToISO(num) {
    if (!isFinite(num) || num < 20000 || num > 90000) return null;
    const ms = Math.round((num - 25569) * 86400 * 1000);
    const d = new Date(ms);
    return CC.toISODate(d);
  }

  function normalizeDateInput(val) {
    if (val == null || val === '') return null;
    if (typeof val === 'number') return excelSerialToISO(val);
    const s = String(val).trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
    const dmy = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
    if (dmy) return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
    return null;
  }

  async function parseXlsxFile(file) {
    const buffer = await file.arrayBuffer();
    const entries = await CC.Zip.readZipEntries(buffer);

    const wbXml = entries.get('xl/workbook.xml');
    if (!wbXml) throw new Error('Struktur file .xlsx tidak valid (workbook.xml tidak ditemukan).');
    const relsXml = entries.get('xl/_rels/workbook.xml.rels');
    const relMap = {};
    if (relsXml) {
      const rDoc = parseXml(relsXml);
      Array.from(rDoc.getElementsByTagName('Relationship')).forEach(el => {
        const tgt = el.getAttribute('Target') || '';
        relMap[el.getAttribute('Id')] = tgt.startsWith('/') ? tgt.slice(1) : (tgt.startsWith('xl/') ? tgt : `xl/${tgt}`);
      });
    }

    // Parse shared strings table if present
    const sharedStrings = [];
    const ssXml = entries.get('xl/sharedStrings.xml');
    if (ssXml) {
      const ssDoc = parseXml(ssXml);
      Array.from(ssDoc.getElementsByTagName('si')).forEach(si => {
        const tNodes = si.getElementsByTagName('t');
        let txt = '';
        for (let i = 0; i < tNodes.length; i++) txt += tNodes[i].textContent || '';
        sharedStrings.push(txt);
      });
    }

    const wbDoc = parseXml(wbXml);
    const sheetEls = Array.from(wbDoc.getElementsByTagName('sheet'));
    const sheetNames = [];
    const sheets = {};

    sheetEls.forEach((shEl, idx) => {
      const name = shEl.getAttribute('name') || `Sheet${idx + 1}`;
      const rid = shEl.getAttribute('r:id') || shEl.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
      const path = relMap[rid] || `xl/worksheets/sheet${idx + 1}.xml`;
      const xml = entries.get(path);
      if (!xml) return;

      const sDoc = parseXml(xml);
      const rowEls = Array.from(sDoc.getElementsByTagName('row'));
      const grid = [];

      rowEls.forEach(rowEl => {
        const rowNum = parseInt(rowEl.getAttribute('r'), 10) || (grid.length + 1);
        const cells = Array.from(rowEl.getElementsByTagName('c'));
        const rowArr = [];
        cells.forEach(c => {
          const ref = c.getAttribute('r') || '';
          const colLetters = (ref.match(/^[A-Z]+/i) || ['A'])[0].toUpperCase();
          const cIdx = colIndex(colLetters) - 1;
          const t = c.getAttribute('t') || '';
          let val = '';
          if (t === 'inlineStr') {
            const isNode = c.getElementsByTagName('t')[0];
            val = isNode ? (isNode.textContent || '') : '';
          } else if (t === 's') {
            const vNode = c.getElementsByTagName('v')[0];
            val = vNode ? (sharedStrings[parseInt(vNode.textContent, 10)] || '') : '';
          } else if (t === 'str') {
            const vNode = c.getElementsByTagName('v')[0];
            val = vNode ? (vNode.textContent || '') : '';
          } else if (t === 'b') {
            const vNode = c.getElementsByTagName('v')[0];
            val = vNode && vNode.textContent === '1' ? 'Ya' : 'Tidak';
          } else {
            const vNode = c.getElementsByTagName('v')[0];
            if (vNode && vNode.textContent !== '') {
              const num = Number(vNode.textContent);
              val = isFinite(num) ? num : vNode.textContent;
            }
          }
          rowArr[cIdx] = val;
        });
        grid[rowNum - 1] = rowArr;
      });

      sheetNames.push(name);
      sheets[name] = grid.filter(Boolean);
    });

    return { sheetNames, sheets };
  }

  // Locate header row automatically (searches first 10 rows for matching column keywords)
  function extractTableRecords(rows, keywords) {
    let hdrIdx = -1;
    let headers = [];
    for (let i = 0; i < Math.min(10, rows.length); i++) {
      const r = rows[i] || [];
      const norm = r.map(c => String(c || '').trim().toLowerCase());
      const hits = keywords.filter(kw => norm.some(h => h.includes(kw))).length;
      if (hits >= Math.min(2, keywords.length)) {
        hdrIdx = i;
        headers = norm;
        break;
      }
    }
    if (hdrIdx === -1) return { headers: [], records: [] };
    const records = [];
    for (let i = hdrIdx + 1; i < rows.length; i++) {
      const r = rows[i] || [];
      if (r.every(c => c == null || String(c).trim() === '')) continue;
      // Skip total/summary footer rows
      const first = String(r[0] || '').trim().toUpperCase();
      if (first.startsWith('TOTAL')) continue;
      records.push({ rowNumber: i + 1, raw: r, headers });
    }
    return { headers, records };
  }

  function getCol(rec, candidates) {
    for (const kw of candidates) {
      const idx = rec.headers.findIndex(h => h.includes(kw));
      if (idx !== -1 && rec.raw[idx] !== undefined) return rec.raw[idx];
    }
    return '';
  }

  function parseCleanNumber(v) {
    if (typeof v === 'number') return v;
    const s = String(v || '').replace(/rp|\s/gi, '').replace(/\./g, '').replace(',', '.');
    const n = Number(s);
    return isFinite(n) ? n : NaN;
  }

  // Build validated Import Plan before modifying IndexedDB
  async function buildImportPlan(parsed, targetType, sheetName) {
    const rows = parsed.sheets[sheetName];
    if (!rows || !rows.length) throw new Error(`Sheet "${sheetName}" kosong atau tidak ditemukan.`);

    const [categories, products, ingredients, expenses] = await Promise.all([
      CC.DB.getAll('categories'), CC.DB.getAll('products'), CC.DB.getAll('ingredients'), CC.DB.getAll('expenses')
    ]);

    const toCreate = [];
    const toUpdate = [];
    const skipped = [];
    const errors = [];
    const validUnits = ['gram', 'kilogram', 'liter', 'ml', 'pcs'];

    if (targetType === 'products') {
      const { records } = extractTableRecords(rows, ['nama produk', 'harga']);
      if (!records.length) throw new Error('Header kolom "Nama Produk" dan "Harga" tidak ditemukan di sheet ini.');
      const seen = new Set();
      records.forEach(rec => {
        const id = String(getCol(rec, ['id produk', 'id'])).trim();
        const name = String(getCol(rec, ['nama produk', 'produk', 'nama'])).trim();
        const catName = String(getCol(rec, ['kategori'])).trim() || 'Coffee';
        const price = parseCleanNumber(getCol(rec, ['harga jual', 'harga baru', 'harga']));
        const statusRaw = String(getCol(rec, ['status'])).trim().toLowerCase();
        const available = statusRaw ? !statusRaw.includes('tidak') && !statusRaw.includes('non') : true;
        const description = String(getCol(rec, ['deskripsi', 'keterangan'])).trim();

        if (!name) { errors.push(`Baris ${rec.rowNumber}: Nama produk kosong.`); return; }
        if (!isFinite(price) || price <= 0) { errors.push(`Baris ${rec.rowNumber} (${name}): Harga tidak valid.`); return; }
        if (seen.has(name.toLowerCase())) { skipped.push(`Baris ${rec.rowNumber}: Duplikat "${name}" di dalam file.`); return; }
        seen.add(name.toLowerCase());

        const existing = products.find(p => (id && p.id === id) || p.name.toLowerCase() === name.toLowerCase());
        const item = { id: existing ? existing.id : (id || CC.uid('prd')), name, catName, price: Math.round(price), available, description, existing };
        if (existing) toUpdate.push(item); else toCreate.push(item);
      });
    } else if (targetType === 'prices') {
      const { records } = extractTableRecords(rows, ['nama produk', 'harga']);
      if (!records.length) throw new Error('Header "Nama Produk" & "Harga Baru/Harga Jual" tidak ditemukan.');
      records.forEach(rec => {
        const id = String(getCol(rec, ['id produk', 'id'])).trim();
        const name = String(getCol(rec, ['nama produk', 'nama'])).trim();
        const price = parseCleanNumber(getCol(rec, ['harga baru', 'harga jual', 'harga']));
        if (!isFinite(price) || price <= 0) { errors.push(`Baris ${rec.rowNumber}: Harga baru tidak valid.`); return; }
        const existing = products.find(p => (id && p.id === id) || (name && p.name.toLowerCase() === name.toLowerCase()));
        if (!existing) { skipped.push(`Baris ${rec.rowNumber}: Produk "${name || id}" tidak ditemukan di database.`); return; }
        toUpdate.push({ existing, newPrice: Math.round(price) });
      });
    } else if (targetType === 'ingredients') {
      const { records } = extractTableRecords(rows, ['nama bahan', 'stok']);
      if (!records.length) throw new Error('Header "Nama Bahan Baku" & "Stok" tidak ditemukan.');
      const seen = new Set();
      records.forEach(rec => {
        const id = String(getCol(rec, ['id bahan', 'id'])).trim();
        const name = String(getCol(rec, ['nama bahan', 'bahan', 'nama'])).trim();
        const stock = parseCleanNumber(getCol(rec, ['stok saat ini', 'stok baru', 'stok']));
        const minStockRaw = getCol(rec, ['stok minimum', 'minimum', 'min']);
        const minStock = minStockRaw === '' ? 100 : parseCleanNumber(minStockRaw);
        const rawUnit = String(getCol(rec, ['satuan'])).trim().toLowerCase();
        const unit = CC.normalizeUnit(rawUnit || 'pcs');

        if (!name) { errors.push(`Baris ${rec.rowNumber}: Nama bahan baku kosong.`); return; }
        if (!isFinite(stock) || stock < 0) { errors.push(`Baris ${rec.rowNumber} (${name}): Jumlah stok tidak valid.`); return; }
        if (!isFinite(minStock) || minStock < 0) { errors.push(`Baris ${rec.rowNumber} (${name}): Stok minimum tidak valid.`); return; }
        if (rawUnit && !validUnits.includes(unit)) { errors.push(`Baris ${rec.rowNumber} (${name}): Satuan "${rawUnit}" tidak didukung.`); return; }
        if (seen.has(name.toLowerCase())) { skipped.push(`Baris ${rec.rowNumber}: Duplikat "${name}" di file.`); return; }
        seen.add(name.toLowerCase());

        const existing = ingredients.find(i => (id && i.id === id) || i.name.toLowerCase() === name.toLowerCase());
        const item = { id: existing ? existing.id : (id || CC.uid('ing')), name, stock, unit, minStock, existing };
        if (existing) toUpdate.push(item); else toCreate.push(item);
      });
    } else if (targetType === 'stock_update') {
      const { records } = extractTableRecords(rows, ['nama bahan', 'stok']);
      if (!records.length) throw new Error('Header "Nama Bahan Baku" & "Stok Baru" tidak ditemukan.');
      records.forEach(rec => {
        const id = String(getCol(rec, ['id bahan', 'id'])).trim();
        const name = String(getCol(rec, ['nama bahan', 'nama'])).trim();
        const newStock = parseCleanNumber(getCol(rec, ['stok baru', 'stok saat ini', 'stok']));
        const note = String(getCol(rec, ['keterangan', 'catatan'])).trim() || 'Update stok dari import Excel';
        if (!isFinite(newStock) || newStock < 0) { errors.push(`Baris ${rec.rowNumber}: Nilai stok tidak valid.`); return; }
        const existing = ingredients.find(i => (id && i.id === id) || (name && i.name.toLowerCase() === name.toLowerCase()));
        if (!existing) { skipped.push(`Baris ${rec.rowNumber}: Bahan "${name || id}" tidak ditemukan di database.`); return; }
        toUpdate.push({ existing, newStock, note });
      });
    } else if (targetType === 'expenses') {
      const { records } = extractTableRecords(rows, ['pengeluaran', 'nominal']);
      if (!records.length) throw new Error('Header "Nama Pengeluaran" & "Nominal" tidak ditemukan.');
      records.forEach(rec => {
        const date = normalizeDateInput(getCol(rec, ['tanggal']));
        const title = String(getCol(rec, ['nama pengeluaran', 'pengeluaran', 'judul'])).trim();
        const cat = String(getCol(rec, ['kategori'])).trim() || 'Biaya operasional lainnya';
        const amount = parseCleanNumber(getCol(rec, ['nominal', 'jumlah', 'total']));
        const note = String(getCol(rec, ['keterangan', 'catatan'])).trim();

        if (!date) { errors.push(`Baris ${rec.rowNumber}: Format tanggal tidak valid (gunakan YYYY-MM-DD).`); return; }
        if (!title) { errors.push(`Baris ${rec.rowNumber}: Nama pengeluaran kosong.`); return; }
        if (!isFinite(amount) || amount <= 0) { errors.push(`Baris ${rec.rowNumber} (${title}): Nominal harus > 0.`); return; }

        const isDup = expenses.some(e => e.date === date && e.title.toLowerCase() === title.toLowerCase() && Number(e.amount) === Math.round(amount));
        if (isDup) { skipped.push(`Baris ${rec.rowNumber}: Duplikat pengeluaran "${title}" (${date}).`); return; }

        const validCat = CC.Seed.EXPENSE_CATEGORIES.includes(cat) ? cat : 'Biaya operasional lainnya';
        toCreate.push({ id: CC.uid('exp'), date, title, category: validCat, amount: Math.round(amount), note, createdAt: new Date().toISOString() });
      });
    } else if (targetType === 'categories') {
      const { records } = extractTableRecords(rows, ['kategori']);
      if (!records.length) throw new Error('Header "Nama Kategori" tidak ditemukan.');
      const seen = new Set(categories.map(c => c.name.toLowerCase()));
      records.forEach(rec => {
        const name = String(getCol(rec, ['nama kategori', 'kategori'])).trim();
        if (!name) { errors.push(`Baris ${rec.rowNumber}: Nama kategori kosong.`); return; }
        if (seen.has(name.toLowerCase())) { skipped.push(`Baris ${rec.rowNumber}: Kategori "${name}" sudah ada.`); return; }
        seen.add(name.toLowerCase());
        toCreate.push({ id: CC.uid('cat'), name });
      });
    }

    return { targetType, sheetName, toCreate, toUpdate, skipped, errors, categories };
  }

  // Execute validated import safely (NEVER deletes historical transactions!)
  async function applyImportPlan(plan, fileName, userName = 'Admin') {
    const nowISO = new Date().toISOString();
    const today = CC.getTodayISO();
    let count = 0;

    if (plan.targetType === 'products') {
      const cats = await CC.DB.getAll('categories');
      const ensureCat = async (catName) => {
        let found = cats.find(c => c.name.toLowerCase() === catName.toLowerCase());
        if (!found) {
          found = { id: CC.uid('cat'), name: catName };
          await CC.DB.add('categories', found);
          cats.push(found);
        }
        return found.id;
      };
      for (const item of plan.toCreate) {
        const categoryId = await ensureCat(item.catName);
        await CC.DB.put('products', {
          id: item.id, name: item.name, categoryId, price: item.price,
          available: item.available, description: item.description,
          image: CC.makeProductArt('default'), createdAt: nowISO
        });
        count++;
      }
      for (const item of plan.toUpdate) {
        const categoryId = await ensureCat(item.catName);
        await CC.DB.put('products', {
          ...item.existing, name: item.name, categoryId, price: item.price,
          available: item.available, description: item.description || item.existing.description
        });
        count++;
      }
    } else if (plan.targetType === 'prices') {
      for (const item of plan.toUpdate) {
        await CC.DB.put('products', { ...item.existing, price: item.newPrice });
        count++;
      }
    } else if (plan.targetType === 'ingredients') {
      for (const item of plan.toCreate) {
        await CC.DB.put('ingredients', { id: item.id, name: item.name, stock: item.stock, unit: item.unit, minStock: item.minStock, updatedAt: nowISO });
        if (item.stock > 0) {
          await CC.DB.add('stock_movements', {
            id: CC.uid('mov'), ingredientId: item.id, ingredientName: item.name,
            type: 'masuk', source: 'import_excel', qty: item.stock, unit: item.unit,
            stockBefore: 0, stockAfter: item.stock, date: today, createdAt: nowISO,
            referenceNo: 'IMPORT', userName, note: `Import bahan baru dari ${fileName}`
          });
        }
        count++;
      }
      for (const item of plan.toUpdate) {
        const before = Number(item.existing.stock) || 0;
        await CC.DB.put('ingredients', { ...item.existing, name: item.name, stock: item.stock, unit: item.unit, minStock: item.minStock, updatedAt: nowISO });
        if (before !== item.stock) {
          await CC.DB.add('stock_movements', {
            id: CC.uid('mov'), ingredientId: item.existing.id, ingredientName: item.name,
            type: item.stock >= before ? 'masuk' : 'keluar', source: 'import_excel',
            qty: Math.abs(Number((item.stock - before).toFixed(3))), unit: item.unit,
            stockBefore: before, stockAfter: item.stock, date: today, createdAt: nowISO,
            referenceNo: 'IMPORT', userName, note: `Update bahan dari ${fileName}`
          });
        }
        count++;
      }
    } else if (plan.targetType === 'stock_update') {
      for (const item of plan.toUpdate) {
        const before = Number(item.existing.stock) || 0;
        await CC.DB.put('ingredients', { ...item.existing, stock: item.newStock, updatedAt: nowISO });
        if (before !== item.newStock) {
          await CC.DB.add('stock_movements', {
            id: CC.uid('mov'), ingredientId: item.existing.id, ingredientName: item.existing.name,
            type: item.newStock >= before ? 'masuk' : 'keluar', source: 'import_excel',
            qty: Math.abs(Number((item.newStock - before).toFixed(3))), unit: item.existing.unit,
            stockBefore: before, stockAfter: item.newStock, date: today, createdAt: nowISO,
            referenceNo: 'IMPORT', userName, note: item.note
          });
        }
        count++;
      }
    } else if (plan.targetType === 'expenses') {
      await CC.DB.bulkPut('expenses', plan.toCreate);
      count = plan.toCreate.length;
    } else if (plan.targetType === 'categories') {
      await CC.DB.bulkPut('categories', plan.toCreate);
      count = plan.toCreate.length;
    }

    const labelMap = {
      products: 'Import Data Produk',
      prices: 'Import Update Harga Produk',
      ingredients: 'Import Data Bahan Baku',
      stock_update: 'Import Update Stok',
      expenses: 'Import Data Pengeluaran',
      categories: 'Import Data Kategori'
    };

    await CC.DB.logSync({
      action: 'import',
      scope: labelMap[plan.targetType] || 'Import Excel',
      fileName,
      recordCount: count,
      status: plan.errors.length ? 'Sebagian' : 'Berhasil',
      userName,
      note: `Baru: ${plan.toCreate.length}, Diperbarui: ${plan.toUpdate.length}, Dilewati: ${plan.skipped.length}, Error: ${plan.errors.length}`
    });
    await CC.App.refreshAlerts();
    return count;
  }

  CC.Excel = {
    buildXlsxBlob,
    exportFullWorkbook,
    exportFinancialWorkbook,
    exportInventoryWorkbook,
    exportSingle,
    downloadImportTemplate,
    parseXlsxFile,
    buildImportPlan,
    applyImportPlan
  };
})(window.CC);
