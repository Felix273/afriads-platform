import { Document, Font, G, Image, Page, Path, pdf, StyleSheet, Svg, Text, View } from "@react-pdf/renderer";
import { artPicker } from "@/components/poster";
import { formatDate, toIso } from "./dates";
import { costPerSale, money, number } from "./format";
import { LOGO_GROUPS, LOGO_VIEWBOX } from "./logo-paths";
import { weekdays, type Summary } from "./metrics";
import { buildReport, buildStreet, figures, totalsLine, weekWords } from "./report";
import { STREET_SHAPE, streetImage, thumbImage } from "./street-image";
import type { Workspace } from "./types";

Font.register({ family: "Figtree", fonts: [{ src: "/fonts/figtree-400.ttf", fontWeight: 400 }, { src: "/fonts/figtree-600.ttf", fontWeight: 600 }] });
Font.registerHyphenationCallback((word) => [word]);

const NAVY = "#0E1F35", SLATE = "#55677B", LINE = "#D8E0E7", TEAL = "#19C6B7", SIDE = 30;
const COLUMNS = ["28%", "18%", "14%", "20%", "20%"];
const s = StyleSheet.create({
  page: { paddingTop: 40, paddingBottom: 56, fontFamily: "Figtree", fontSize: 10.5, lineHeight: 1.4, color: NAVY },
  street: { marginTop: -40, height: STREET_SHAPE.height, position: "relative" },
  over: { position: "absolute", top: 30, left: SIDE, right: SIDE, color: "#FFFFFF" },
  body: { paddingHorizontal: SIDE },
  muted: { color: SLATE },
  h2: { fontSize: 16, fontWeight: 600, letterSpacing: -0.3, lineHeight: 1.25 },
  row: { flexDirection: "row", borderBottom: `1 solid ${LINE}`, paddingVertical: 8 },
  num: { textAlign: "right" },
  foot: { position: "absolute", top: 804, left: SIDE, right: SIDE, fontSize: 8.5, color: SLATE },
});

function Logo({ light = false }: { light?: boolean }) {
  return (
    <Svg viewBox={LOGO_VIEWBOX} width={104} height={20}>
      {LOGO_GROUPS.map((group) => (
        <G key={group.transform} transform={group.transform}>
          {group.paths.map((path) => <Path key={path.d} d={path.d} fill={light && path.fill.toUpperCase() === NAVY ? "#FFFFFF" : path.fill} fillRule="evenodd" />)}
        </G>
      ))}
    </Svg>
  );
}

async function gather(workspace: Workspace, summary: Summary) {
  const report = buildReport(summary), street = buildStreet(summary), art = artPicker(workspace);
  const [picture, ...thumbs] = await Promise.all([
    streetImage(street, art),
    ...report.meaning.map((line) => (line.about ? thumbImage(art(line.about)) : Promise.resolve(null))),
  ]);
  return { report, street, picture: picture!, thumbs, week: weekdays(workspace.rows, summary.range) };
}

type Data = Awaited<ReturnType<typeof gather>>;

function ReportDocument({ workspace, summary, data }: { workspace: Workspace; summary: Summary; data: Data }) {
  const { range, campaigns } = summary;
  const { report, street, picture, thumbs, week } = data;
  const dates = `${formatDate(range.from)} to ${formatDate(range.to)}`;
  const top = week ? Math.max(...week.values) : 0;
  const words = week && weekWords(week);
  // Long campaign names need a smaller headline to stay clear of the billboards.
  const size = report.headline.length > 90 ? 18 : report.headline.length > 60 ? 23 : 31;
  return (
    <Document title={`${workspace.businessName}: ${report.headline}`} author="AfriAds" language="en">
      <Page size="A4" style={s.page}>
        <Text style={s.foot} fixed>{workspace.source === "sample" ? "Sample data. These are not real results." : "Based on results exported from your ad account."} Made on {formatDate(toIso(new Date()))}.</Text>
        <Text style={[s.foot, { textAlign: "right" }]} fixed render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />

        <View style={s.street}>
          <Image src={picture} style={{ width: STREET_SHAPE.width, height: STREET_SHAPE.height }} />
          <View style={s.over}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}><Text style={{ fontWeight: 600, maxWidth: 360 }}>{workspace.businessName}</Text><Logo light /></View>
            <Text style={{ fontSize: size, fontWeight: 600, lineHeight: 1.04, letterSpacing: size * -0.035, maxWidth: 400 }}>{report.headline}</Text>
            <Text style={{ marginTop: 7, color: "#D8E0E7" }}>{street ? `What every ${money(street.amount)} brought in, ${dates}` : dates}</Text>
          </View>
        </View>

        <View style={s.body}>
          <View style={{ flexDirection: "row", borderBottom: `1 solid ${LINE}`, paddingVertical: 14, marginBottom: 18 }}>
            {figures(summary).map(([label, value], i) => (
              <View key={label} style={{ width: "25%", paddingLeft: i ? 12 : 0, borderLeft: i ? `1 solid ${LINE}` : undefined }}><Text style={s.muted}>{label}</Text><Text style={{ fontSize: 16, fontWeight: 600, letterSpacing: -0.3, lineHeight: 1.3 }}>{value}</Text></View>
            ))}
          </View>

          <Text style={[s.h2, { marginBottom: 4 }]} minPresenceAhead={60}>What this means</Text>
          {report.meaning.map((line, i) => (
            <View key={line.text} style={{ flexDirection: "row", alignItems: "center", paddingVertical: 8, borderTop: i ? `1 solid ${LINE}` : undefined }} wrap={false}>
              {thumbs[i] && <Image src={thumbs[i]!} style={{ width: 34, height: 34, borderRadius: 5, marginRight: 12 }} />}
              <Text style={{ flex: 1, fontSize: 11.5 }}>{line.text}</Text>
            </View>
          ))}

          {week && words && (
            <View wrap={false} style={{ marginTop: 20 }}>
              <Text style={s.h2}>{words.title}</Text>
              <Text style={s.muted}>{words.note}</Text>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", height: 170, marginTop: 8 }}>
                {words.days.map((day, i) => (
                  <View key={day.name} style={{ width: "13.4%", alignItems: "center" }}>
                    <Text style={{ fontWeight: 600, marginBottom: 3 }}>{day.value}</Text>
                    <View style={{ width: "100%", height: (week.values[i] / top) * 118, borderTopLeftRadius: 3, borderTopRightRadius: 3, backgroundColor: i === week.best ? TEAL : NAVY }} />
                    <Text style={{ marginTop: 5 }}>{day.name.slice(0, 3)}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          <Text style={[s.h2, { marginTop: 28, marginBottom: 4 }]} minPresenceAhead={70}>All ads</Text>
          <View style={[s.row, s.muted]}>
            {["Ad", "Spend", "Clicks", "Sales", "Cost for each sale"].map((label, i) => <Text key={label} style={[{ width: COLUMNS[i] }, i > 0 ? s.num : {}]}>{label}</Text>)}
          </View>
          {campaigns.map((item) => (
            <View key={item.name} style={s.row} wrap={false}>
              <Text style={{ width: COLUMNS[0], fontWeight: 600 }}>{item.name}</Text>
              <Text style={[{ width: COLUMNS[1] }, s.num]}>{money(item.spend)}</Text>
              <Text style={[{ width: COLUMNS[2] }, s.num]}>{number(item.clicks)}</Text>
              <Text style={[{ width: COLUMNS[3] }, s.num]}>{item.sales === null ? "Not recorded" : number(item.sales)}{item.salesFrom === "you" ? " (added by you)" : ""}</Text>
              <Text style={[{ width: COLUMNS[4] }, s.num]}>{item.sales === null ? "Not known" : costPerSale(item.sales, item.costPerSale)}</Text>
            </View>
          ))}
          <Text style={[s.muted, { marginTop: 10 }]}>{street && street.more > 0 ? `The billboards show ${street.boards.length} of ${campaigns.length} ads. ` : ""}{totalsLine(summary)}</Text>
        </View>
      </Page>
    </Document>
  );
}

export async function renderReport(workspace: Workspace, summary: Summary): Promise<Blob> {
  const data = await gather(workspace, summary);
  return pdf(<ReportDocument workspace={workspace} summary={summary} data={data} />).toBlob();
}
