import "server-only";
import path from "node:path";
import { Document, Font, Image, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { formatNZDate } from "../dates";
import { formatNZD } from "../settings";
import { optionName } from "./catalogue";
import { hoursText } from "./price";
import type { CustomerOffer } from "./present";

// Paths are spelled out in full so the build can tell exactly which files are needed.
Font.register({ family: "Geist", fonts: [
  { src: path.join(process.cwd(), "src/assets/fonts/Geist-Regular.ttf") },
  { src: path.join(process.cwd(), "src/assets/fonts/Geist-Bold.ttf"), fontWeight: 700 },
] });
Font.registerHyphenationCallback((w) => [w]);

const BLUE = "#0b74b8", ORANGE = "#f58a07", GREY = "#525252", LINE = "#e5e5e5";
const s = StyleSheet.create({
  page: { fontFamily: "Geist", fontSize: 10, lineHeight: 1.45, color: "#111", paddingTop: 36, paddingBottom: 60, paddingHorizontal: 42 },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderBottomWidth: 3, borderBottomColor: ORANGE, paddingBottom: 10, marginBottom: 16 },
  brand: { flexDirection: "row", alignItems: "center", gap: 10 },
  logo: { width: 52, height: 52 },
  h1: { fontSize: 18, fontWeight: 700, lineHeight: 1.2 },
  h2: { fontSize: 11, fontWeight: 700, color: BLUE, marginBottom: 4 },
  grey: { color: GREY },
  section: { marginBottom: 14 },
  row: { flexDirection: "row", justifyContent: "space-between", gap: 12, paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: LINE },
  bullet: { flexDirection: "row", gap: 6 },
  cols: { flexDirection: "row", gap: 24 },
  col: { flex: 1 },
  total: { flexDirection: "row", justifyContent: "space-between", backgroundColor: BLUE, color: "#fff", padding: 10, borderRadius: 4, marginTop: 8, fontSize: 13, fontWeight: 700 },
  foot: { position: "absolute", bottom: 26, left: 42, right: 42, flexDirection: "row", justifyContent: "space-between", fontSize: 8, color: GREY, borderTopWidth: 1, borderTopColor: LINE, paddingTop: 6 },
  draft: { position: "absolute", top: 12, right: 42, color: "#b91c1c", fontWeight: 700 },
});
const Bullets = ({ items }: { items: string[] }) => <>{items.map((x) => <View key={x} style={s.bullet}><Text style={{ color: ORANGE }}>•</Text><Text style={{ flex: 1 }}>{x}</Text></View>)}</>;
const Block = ({ title, items }: { title: string; items: string[] }) => (items.length ? <View style={s.section}><Text style={s.h2}>{title}</Text><Bullets items={items} /></View> : null);
const Row = ({ k, v }: { k: string; v: string }) => <View style={s.row} wrap={false}><Text style={{ ...s.grey, width: 120 }}>{k}</Text><Text style={{ flex: 1, textAlign: "right" }}>{v}</Text></View>;

export type PdfInfo = { option: number; version: number; draft: boolean; acceptedOn?: string; acceptedBy?: string; office: { phone: string; email: string; address: string }; termsUrl: string; link?: string };
function QuotePdf({ o, i }: { o: CustomerOffer; i: PdfInfo }) {
  return (
    <Document title={`Quotation ${o.reference}`} author="Sweet as Mover" language="en-NZ">
      <Page size="A4" style={s.page}>
        {i.draft && <Text style={s.draft} fixed>DRAFT, NOT SENT</Text>}
        <View style={s.head}>
          <View style={s.brand}>
            {/* eslint-disable-next-line jsx-a11y/alt-text -- PDF image, not HTML */}
            <Image src={path.join(process.cwd(), "public/images/logo.png")} style={s.logo} />
            <View><Text style={{ fontSize: 13, fontWeight: 700 }}>Sweet as Mover</Text><Text style={s.grey}>{i.office.phone}</Text><Text style={s.grey}>{i.office.email}</Text></View>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={s.h1}>Quotation</Text>
            <Text style={s.grey}>{o.reference} · {optionName(i.option)}{i.version > 1 ? `, version ${i.version}` : ""}</Text>
            <Text style={s.grey}>{formatNZDate(o.sentOn)}</Text>
          </View>
        </View>

        <View style={{ ...s.cols, ...s.section }}>
          <View style={s.col}><Text style={s.h2}>Prepared for</Text><Text>{o.customerName}</Text>{o.route.map((r) => <Text key={r.label}><Text style={s.grey}>{r.label}: </Text>{r.address}</Text>)}</View>
          <View style={s.col}><Text style={s.h2}>{o.title || o.kindLabel}</Text>{o.schedule.map(([k, v]) => <Text key={k}><Text style={s.grey}>{k}: </Text>{v}</Text>)}</View>
        </View>

        <View style={{ ...s.cols }}>
          <View style={s.col}><Block title="Your team" items={o.team} /></View>
          <View style={s.col}><Block title="Included" items={o.included} /></View>
        </View>
        {o.equipment ? <Text style={s.section}>{o.equipment}</Text> : null}

        <View style={s.section}>
          <Text style={s.h2}>Price (NZD, including GST)</Text>
          {o.hourlyCents ? <Row k="Hourly rate" v={`${formatNZD(o.hourlyCents)} per hour`} /> : null}
          {o.lines.map((l, n) => <View key={n} style={s.row} wrap={false}><Text style={{ flex: 1 }}>{l.label}{l.note ? ` (${l.note})` : ""}</Text><Text>{l.cents == null ? "On actual time" : formatNZD(l.cents)}</Text></View>)}
          {o.totalCents != null && <View style={s.total} wrap={false}><Text>{o.hourly ? "Estimated total" : "Total fixed price"}</Text><Text>{formatNZD(o.totalCents)} incl. GST</Text></View>}
          {o.gstCents != null && <Text style={{ ...s.grey, marginTop: 4, textAlign: "right" }}>Includes GST of {formatNZD(o.gstCents)}</Text>}
          {o.priceNotes.map((n) => <Text key={n} style={s.grey}>{n}</Text>)}
        </View>
        {o.extraRates.length > 0 && <View style={s.section}><Text style={s.h2}>Charged separately, not in the total above</Text>
          {o.extraRates.map((e) => <Row key={e.label} k={e.label} v={`${formatNZD(e.rateCents)} per hour including GST${e.hours ? `, about ${hoursText(e.hours)} (estimated ${formatNZD(e.estimateCents)})` : ""}`} />)}</View>}
        <Block title="Not included" items={o.excluded} />
        <Block title="Please note" items={o.conditions} />
        {o.deposit ? <View style={s.section}><Text style={s.h2}>Payment</Text><Text>{o.deposit}</Text></View> : null}

        <View style={s.section} wrap={false}>
          {i.acceptedOn ? <Text style={{ fontWeight: 700 }}>Accepted by {i.acceptedBy} on {i.acceptedOn}.</Text>
            : <Text>This quotation is valid until {formatNZDate(o.validUntil)}.{i.link ? ` View and accept it online: ${i.link}` : ""}</Text>}
          <Text style={s.grey}>Our terms and conditions apply: {i.termsUrl}</Text>
          <Text style={{ marginTop: 10 }}>{o.sender}</Text><Text>{o.signature}</Text>
        </View>
        <View style={s.foot} fixed><Text>Sweet as Mover, {i.office.address}</Text><Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} /></View>
      </Page>
    </Document>
  );
}
export const quotePdf = (o: CustomerOffer, i: PdfInfo) => renderToBuffer(<QuotePdf o={o} i={i} />);
export const pdfResponse = (buf: Buffer, reference: string, option: number) => new Response(new Uint8Array(buf), { headers: {
  "Content-Type": "application/pdf", "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex",
  "Content-Disposition": `attachment; filename="Sweet-as-Mover-quote-${reference.replace(/[^\w-]/g, "")}-${optionName(option).replace(" ", "-")}.pdf"`,
} });
