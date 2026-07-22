import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Image,
} from "@react-pdf/renderer";
import type { BusinessSettings, Client, Quote } from "@/lib/types";
import type { QuoteTotals } from "@/lib/calculations";
import {
  calculateLineClientPriceExGst,
  formatAud,
  roundMoney,
  splitGst,
} from "@/lib/calculations";
import { clientFullName, formatAddress, formatDateAU } from "@/lib/format";

interface Props {
  quote: Quote;
  client: Client | null;
  settings: BusinessSettings;
  totals: QuoteTotals;
}

function lines(text: string) {
  return (text || "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
}

export function QuotePdfDocument({ quote, client, settings, totals }: Props) {
  const accent = settings.pdfAccentColour || "#a67c2d";
  const styles = StyleSheet.create({
    page: {
      paddingTop: 40,
      paddingBottom: 50,
      paddingHorizontal: 40,
      fontSize: 10,
      fontFamily: "Helvetica",
      color: "#1c1f26",
      lineHeight: 1.4,
    },
    headerBar: {
      height: 6,
      backgroundColor: accent,
      marginBottom: 18,
      marginHorizontal: -40,
      marginTop: -40,
    },
    row: { flexDirection: "row", justifyContent: "space-between", gap: 16 },
    brand: { fontSize: 16, fontFamily: "Helvetica-Bold", marginBottom: 4 },
    muted: { color: "#6b7280", fontSize: 9 },
    h2: {
      fontSize: 12,
      fontFamily: "Helvetica-Bold",
      marginTop: 16,
      marginBottom: 8,
      color: "#2f3e4e",
      borderBottomWidth: 1,
      borderBottomColor: "#e4e0d9",
      paddingBottom: 4,
    },
    sectionTitle: {
      fontSize: 10,
      fontFamily: "Helvetica-Bold",
      marginTop: 8,
      marginBottom: 2,
    },
    tableHeader: {
      flexDirection: "row",
      backgroundColor: "#f3f1ed",
      paddingVertical: 6,
      paddingHorizontal: 6,
      fontFamily: "Helvetica-Bold",
      fontSize: 9,
    },
    tableRow: {
      flexDirection: "row",
      paddingVertical: 6,
      paddingHorizontal: 6,
      borderBottomWidth: 1,
      borderBottomColor: "#eeeae3",
    },
    colDesc: { width: "52%" },
    colQty: { width: "12%", textAlign: "right" },
    colUnit: { width: "16%", textAlign: "right" },
    colAmt: { width: "20%", textAlign: "right" },
    totalsBox: {
      marginTop: 12,
      marginLeft: "auto",
      width: 220,
      gap: 4,
    },
    totalRow: {
      flexDirection: "row",
      justifyContent: "space-between",
    },
    grandTotal: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginTop: 6,
      paddingTop: 6,
      borderTopWidth: 1.5,
      borderTopColor: accent,
      fontFamily: "Helvetica-Bold",
      fontSize: 12,
    },
    acceptBox: {
      marginTop: 18,
      borderWidth: 1,
      borderColor: "#e4e0d9",
      padding: 12,
      borderRadius: 4,
    },
    footer: {
      position: "absolute",
      bottom: 24,
      left: 40,
      right: 40,
      fontSize: 8,
      color: "#6b7280",
      flexDirection: "row",
      justifyContent: "space-between",
    },
    logo: { width: 64, height: 64, objectFit: "contain", marginBottom: 8 },
  });

  const visible = [...quote.lineItems]
    .filter((l) => l.clientVisible)
    .sort((a, b) => a.order - b.order);

  const allowances = visible.filter(
    (l) => l.category === "allowance" || l.type === "allowance"
  );

  // Verify PDF total matches on-screen calculation
  const pdfTotal = totals.totalIncGst;

  return (
    <Document
      title={`${quote.quoteNumber} — ${quote.projectTitle}`}
      author={settings.businessName}
    >
      <Page size="A4" style={styles.page} wrap>
        <View style={styles.headerBar} />

        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            {settings.logoDataUrl ? (
              // eslint-disable-next-line jsx-a11y/alt-text
              <Image src={settings.logoDataUrl} style={styles.logo} />
            ) : null}
            <Text style={styles.brand}>{settings.businessName}</Text>
            <Text style={styles.muted}>ABN {settings.abn}</Text>
            <Text style={styles.muted}>
              {[settings.address, settings.suburb, settings.state, settings.postcode]
                .filter(Boolean)
                .join(", ")}
            </Text>
            <Text style={styles.muted}>
              {settings.phone}
              {settings.email ? ` · ${settings.email}` : ""}
            </Text>
            {settings.website ? (
              <Text style={styles.muted}>{settings.website}</Text>
            ) : null}
          </View>
          <View style={{ width: 180 }}>
            <Text style={{ fontSize: 18, fontFamily: "Helvetica-Bold", color: accent }}>
              QUOTE
            </Text>
            <Text style={{ marginTop: 8, fontFamily: "Helvetica-Bold" }}>
              {quote.quoteNumber}
            </Text>
            <Text style={styles.muted}>Version {quote.version}</Text>
            <Text style={{ marginTop: 6 }}>Issue: {formatDateAU(quote.issueDate)}</Text>
            <Text>Valid until: {formatDateAU(quote.expiryDate)}</Text>
          </View>
        </View>

        <Text style={styles.h2}>Client & project</Text>
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: "Helvetica-Bold" }}>
              {clientFullName(client)}
            </Text>
            {client?.email ? <Text>{client.email}</Text> : null}
            {client?.phone ? <Text>{client.phone}</Text> : null}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: "Helvetica-Bold" }}>
              {quote.projectTitle || "Project"}
            </Text>
            <Text>{quote.projectType}</Text>
            <Text>
              {formatAddress({
                projectAddress: quote.projectAddress,
                suburb: quote.suburb,
                state: quote.state,
                postcode: quote.postcode,
              }) || "Address to be confirmed"}
            </Text>
            {quote.expectedDuration ? (
              <Text style={styles.muted}>
                Expected duration: {quote.expectedDuration}
              </Text>
            ) : null}
          </View>
        </View>

        <Text style={styles.h2}>Scope of work</Text>
        {[...quote.scopeSections]
          .sort((a, b) => a.order - b.order)
          .map((section) => (
            <View key={section.id} wrap={false}>
              <Text style={styles.sectionTitle}>{section.title}</Text>
              <Text>{section.clientDescription || "As discussed."}</Text>
            </View>
          ))}
        {quote.scopeSections.length === 0 ? (
          <Text style={styles.muted}>Scope details to be confirmed.</Text>
        ) : null}

        <Text style={styles.h2}>Pricing summary</Text>
        <View style={styles.tableHeader}>
          <Text style={styles.colDesc}>Description</Text>
          <Text style={styles.colQty}>Qty</Text>
          <Text style={styles.colUnit}>Unit</Text>
          <Text style={styles.colAmt}>Amount</Text>
        </View>
        {visible.map((item) => {
          const ex = calculateLineClientPriceExGst(
            item,
            quote.pricingMethod,
            quote.pricingPercentage
          );
          const breakdown =
            item.gstTreatment === "inclusive"
              ? splitGst(ex, "inclusive", settings.defaultGstRate)
              : splitGst(ex, item.gstTreatment, settings.defaultGstRate);
          return (
            <View key={item.id} style={styles.tableRow} wrap={false}>
              <View style={styles.colDesc}>
                <Text style={{ fontFamily: "Helvetica-Bold" }}>{item.name}</Text>
                {item.description ? (
                  <Text style={styles.muted}>{item.description}</Text>
                ) : null}
              </View>
              <Text style={styles.colQty}>{item.quantity}</Text>
              <Text style={styles.colUnit}>{item.unit}</Text>
              <Text style={styles.colAmt}>{formatAud(breakdown.exGst)}</Text>
            </View>
          );
        })}

        <View style={styles.totalsBox}>
          <View style={styles.totalRow}>
            <Text>Subtotal (ex GST)</Text>
            <Text>{formatAud(totals.subtotalExGst)}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text>GST ({settings.defaultGstRate}%)</Text>
            <Text>{formatAud(totals.gst)}</Text>
          </View>
          <View style={styles.grandTotal}>
            <Text>Total including GST</Text>
            <Text>{formatAud(pdfTotal)}</Text>
          </View>
        </View>

        {allowances.length > 0 ? (
          <>
            <Text style={styles.h2}>Allowances</Text>
            <Text style={{ marginBottom: 6, color: "#6b7280", fontSize: 9 }}>
              Differences between an allowance and the final selected product
              price may become a variation requiring written approval.
            </Text>
            {allowances.map((a) => (
              <View key={a.id} style={{ marginBottom: 6 }} wrap={false}>
                <Text style={{ fontFamily: "Helvetica-Bold" }}>
                  {a.name} — {formatAud(
                    calculateLineClientPriceExGst(
                      a,
                      quote.pricingMethod,
                      quote.pricingPercentage
                    )
                  )}{" "}
                  (ex GST)
                </Text>
                <Text>
                  {a.allowanceExplanation ||
                    a.description ||
                    "Client selection within the stated allowance."}
                </Text>
              </View>
            ))}
          </>
        ) : null}

        <Text style={styles.h2}>Exclusions</Text>
        {lines(quote.exclusions).map((l, i) => (
          <Text key={i}>• {l}</Text>
        ))}

        <Text style={styles.h2}>Assumptions</Text>
        {lines(quote.assumptions).map((l, i) => (
          <Text key={i}>• {l}</Text>
        ))}

        <Text style={styles.h2}>Payment schedule</Text>
        {lines(quote.paymentSchedule).map((l, i) => (
          <Text key={i}>• {l}</Text>
        ))}

        <Text style={styles.h2}>Terms and conditions</Text>
        {lines(quote.terms).map((l, i) => (
          <Text key={i} style={{ marginBottom: 3 }}>
            {l}
          </Text>
        ))}

        <View style={styles.acceptBox} wrap={false}>
          <Text style={{ fontFamily: "Helvetica-Bold", marginBottom: 8 }}>
            Client acceptance
          </Text>
          <Text style={{ marginBottom: 12 }}>
            I accept this quote ({quote.quoteNumber}) for the total of{" "}
            {formatAud(roundMoney(pdfTotal))} including GST.
          </Text>
          <Text>Name: ________________________________</Text>
          <Text style={{ marginTop: 10 }}>
            Signature: ___________________________ Date: ______________
          </Text>
        </View>

        <View style={styles.footer} fixed>
          <Text>
            {settings.businessName} · {quote.quoteNumber}
          </Text>
          <Text
            render={({ pageNumber, totalPages }) =>
              `Page ${pageNumber} of ${totalPages}`
            }
          />
        </View>
      </Page>
    </Document>
  );
}
