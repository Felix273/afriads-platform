import { Document, Font, G, Page, Path, pdf, StyleSheet, Svg, Text, View } from "@react-pdf/renderer";
import { formatDate, toIso } from "./dates";
import { costPerSale, money, number, NOT_AVAILABLE } from "./format";
import { LOGO_GROUPS, LOGO_VIEWBOX } from "./logo-paths";
import type { Summary } from "./metrics";
import { totalsLine, type Report } from "./report";

Font.register({ family: "Figtree", fonts: [{ src: "/fonts/figtree-400.ttf", fontWeight: 400 }, { src: "/fonts/figtree-600.ttf", fontWeight: 600 }] });
Font.registerHyphenationCallback((word) => [word]);

const NAVY = "#0E1F35", SLATE = "#55677B", LINE = "#D8E0E7", TEAL = "#0A726B", STEEL = "#7F90A2";
const s = StyleSheet.create({
  page: { padding: 56, paddingBottom: 72, fontFamily: "Figtree", fontSize: 10.5, lineHeight: 1.4, color: NAVY },
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 32 },
  muted: { color: SLATE },
  title: { fontSize: 24, fontWeight: 600, lineHeight: 1.2, marginBottom: 6 },
  bar: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  totals: { flexDirection: "row", borderTop: `1 solid ${LINE}`, borderBottom: `1 solid ${LINE}`, paddingVertical: 14, marginVertical: 20 },
  h2: { fontSize: 13, fontWeight: 600, marginBottom: 6 },
  row: { flexDirection: "row", borderBottom: `1 solid ${LINE}`, paddingVertical: 7 },
  num: { textAlign: "right" },
  foot: { position: "absolute", left: 56, right: 56, bottom: 32, fontSize: 8.5, color: SLATE, flexDirection: "row", justifyContent: "space-between" },
});

type Input = { businessName: string; sample: boolean; summary: Summary; report: Report };

function ReportDocument({ businessName, sample, summary, report }: Input) {
  const { totals, range, campaigns } = summary;
  const max = Math.max(...report.bars.map((bar) => bar.value), 0);
  const COLUMNS = ["28%", "18%", "14%", "20%", "20%"];
  const figures = [
    ["Spend", money(totals.spend)], ["Clicks", number(totals.clicks)],
    ["Sales", totals.sales === null ? NOT_AVAILABLE : number(totals.sales)], ["Cost for each sale", costPerSale(totals.sales, totals.costPerSale)],
  ];
  return (
    <Document title={`${businessName}: ${report.headline}`} author="AfriAds" language="en">
      <Page size="A4" style={s.page}>
        <View style={s.top}>
          <Svg viewBox={LOGO_VIEWBOX} width={119} height={23}>
            {LOGO_GROUPS.map((group) => (
              <G key={group.transform} transform={group.transform}>
                {group.paths.map((path) => <Path key={path.d} d={path.d} fill={path.fill} fillRule="evenodd" />)}
              </G>
            ))}
          </Svg>
          <Text style={s.muted}>{businessName}</Text>
        </View>
        <Text style={s.title}>{report.headline}</Text>
        <Text style={[s.muted, { marginBottom: 20 }]}>{report.measure}, {formatDate(range.from)} to {formatDate(range.to)}</Text>
        {report.bars.map((bar) => (
          <View key={bar.name} style={s.bar} wrap={false}>
            <Text style={{ width: 130, paddingRight: 10 }}>{bar.name}</Text>
            <View style={{ width: max ? (bar.value / max) * 260 : 0, height: 10, backgroundColor: bar.best ? TEAL : STEEL }} />
            <Text style={{ marginLeft: 8, fontWeight: 600 }}>{money(bar.value)}</Text>
          </View>
        ))}
        <View style={s.totals} wrap={false}>
          {figures.map(([label, value]) => (
            <View key={label} style={{ width: "25%" }}><Text style={s.muted}>{label}</Text><Text style={{ fontSize: 14, fontWeight: 600 }}>{value}</Text></View>
          ))}
        </View>
        <View wrap={false} style={{ marginBottom: 20 }}>
          <Text style={s.h2}>What this means</Text>
          {report.meaning.map((line) => <Text key={line} style={{ marginBottom: 4 }}>{line}</Text>)}
          {totalsLine(summary) && <Text style={s.muted}>{totalsLine(summary)}</Text>}
        </View>
        <Text style={s.h2}>All campaigns</Text>
        <View style={[s.row, s.muted]}>
          {["Campaign", "Spend", "Clicks", "Sales", "Cost for each sale"].map((label, i) => <Text key={label} style={[{ width: COLUMNS[i] }, i > 0 ? s.num : {}]}>{label}</Text>)}
        </View>
        {campaigns.map((item) => (
          <View key={item.name} style={s.row} wrap={false}>
            <Text style={{ width: COLUMNS[0], fontWeight: 600 }}>{item.name}</Text>
            <Text style={[{ width: COLUMNS[1] }, s.num]}>{money(item.spend)}</Text>
            <Text style={[{ width: COLUMNS[2] }, s.num]}>{number(item.clicks)}</Text>
            <Text style={[{ width: COLUMNS[3] }, s.num]}>{item.sales === null ? NOT_AVAILABLE : number(item.sales)}{item.salesFrom === "you" ? " (added by you)" : ""}</Text>
            <Text style={[{ width: COLUMNS[4] }, s.num]}>{costPerSale(item.sales, item.costPerSale)}</Text>
          </View>
        ))}
        <View style={s.foot} fixed>
          <Text>{sample ? "Sample data. These are not real results." : "Based on results exported from your ad account."}</Text>
          <Text>Made on {formatDate(toIso(new Date()))}</Text>
        </View>
      </Page>
    </Document>
  );
}

export const renderReport = (input: Input): Promise<Blob> => pdf(<ReportDocument {...input} />).toBlob();
