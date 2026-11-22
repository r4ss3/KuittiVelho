import assert from "node:assert/strict"
import { describe, it } from "node:test"
import Stripe from "stripe"
import { isAdminEmail } from "./auth-policy"
import {
  appOrigin,
  clampStatus,
  entitlementFromStripeStatus,
  isSameOrigin,
  isTrustedBrowserMutation,
  isUuid,
  safeNextPath,
  stripeCustomerId,
} from "./billing"
import { buildSummaryCsv, csvCell } from "./csv"
import { buildSummaryWorkbook } from "./summary-workbook"
import ExcelJS from "exceljs"
import { detectReceiptType, resolveReceiptType } from "./files"
import {
  applyRunningNumber,
  buildExportNames,
  sanitizeFilenamePart,
  suggestedBasename,
} from "./filenames"
import { clearRateLimits, takeToken } from "./rate-limit"
import { normalizeReceipt, parseModelJson } from "./receipts"
import { fittedPhotoSize, isRetryableReceiptFailure, shouldResizePhoto } from "./receipt-batch"
import { isSupabaseConfigured } from "./supabase/env"
import { normalizeBusinessId, parseLicenseOrder } from "./license-order"
import { cleanSubscriberEmail, hasMarketingConsent } from "./newsletter"
import {
  EMAIL_SEND_LIMIT_MESSAGE,
  isAuthRateLimit,
  isGoogleOnlyAccount,
  mapAccountUpdateError,
  parseAuthCode,
  parseNewEmail,
  parsePasswordChange,
  parseProfileDetails,
} from "./profile-details"
import { describeAccess, planFromPriceId, stripePriceId, trialDaysRemaining } from "./plans"

describe("ylläpitäjän tunnistus", () => {
  it("hylkää tyhjän osoitteen", () => {
    assert.equal(isAdminEmail("a@example.com", ""), false)
    assert.equal(isAdminEmail("a@example.com", undefined), false)
    assert.equal(isAdminEmail(null, "a@example.com"), false)
  })

  it("vertailu ei välitä kirjainkoosta", () => {
    assert.equal(isAdminEmail("Oma@Example.com", "oma@example.com"), true)
  })

  it("hylkää eri osoitteen", () => {
    assert.equal(isAdminEmail("muu@example.com", "oma@example.com"), false)
  })
})

describe("yrityslisenssin tilaus", () => {
  it("hyväksyy Y-tunnuksen muodossa 1234567-8", () => {
    assert.equal(normalizeBusinessId("2135123-5"), "2135123-5")
    assert.equal(normalizeBusinessId("1572860-0"), "1572860-0")
    assert.equal(normalizeBusinessId(" 0737546-2 "), "0737546-2")
    assert.equal(normalizeBusinessId("12345678"), null)
    assert.equal(normalizeBusinessId("2135123"), null)
  })

  it("hyväksyy täyden tilauksen ja hylkää puutteellisen", () => {
    const order = parseLicenseOrder({
      companyName: " Esimerkki Oy ",
      businessId: "1572860-0",
      contactName: " Aino A ",
      contactEmail: "Tuki@Esimerkki.fi",
      billingMethod: "email",
      einvoiceAddress: " 003715728600 ",
      reference: "  viite  ",
    })
    assert.deepEqual(order, {
      companyName: "Esimerkki Oy",
      businessId: "1572860-0",
      contactName: "Aino A",
      contactEmail: "tuki@esimerkki.fi",
      billingMethod: "email",
      einvoiceAddress: null,
      operatorCode: null,
      reference: "viite",
    })
    const einvoice = parseLicenseOrder({
      companyName: "Esimerkki Oy",
      businessId: "1572860-0",
      contactName: "Aino A",
      contactEmail: "tuki@esimerkki.fi",
      billingMethod: "einvoice",
      einvoiceAddress: "003715728600",
      operatorCode: "OKOYFIHH",
    })
    assert.equal(einvoice?.billingMethod, "einvoice")
    assert.equal(einvoice?.einvoiceAddress, "003715728600")
    assert.equal(einvoice?.operatorCode, "OKOYFIHH")
    assert.equal(
      parseLicenseOrder({
        companyName: "Oy",
        businessId: "1572860-0",
        contactName: "Aino A",
        contactEmail: "ei-osoite",
        billingMethod: "email",
      }),
      null,
    )
    assert.equal(
      parseLicenseOrder({
        companyName: "Esimerkki Oy",
        businessId: "1572860-0",
        contactName: "Aino A",
        contactEmail: "tuki@esimerkki.fi",
        billingMethod: "einvoice",
        einvoiceAddress: "003715728600",
      }),
      null,
    )
    const aliased = parseLicenseOrder({
      company_name: "Esimerkki Oy",
      y_tunnus: "1572860-0",
      contact_name: "Aino A",
      email: "tuki@esimerkki.fi",
      billing_method: "Verkkolasku (OVT)",
      ovt_address: "003715728600",
      operator_code: "OKOYFIHH",
      reference: "viite",
    })
    assert.equal(aliased?.companyName, "Esimerkki Oy")
    assert.equal(aliased?.businessId, "1572860-0")
    assert.equal(aliased?.contactEmail, "tuki@esimerkki.fi")
    assert.equal(aliased?.billingMethod, "einvoice")
    assert.equal(aliased?.einvoiceAddress, "003715728600")
    assert.equal(aliased?.operatorCode, "OKOYFIHH")
  })
})

describe("käyttöraja", () => {
  const start = new Date("2026-11-15T00:00:00.000Z")

  it("näyttää 7 päivän kokeilun ja jäljellä olevat kuitit", () => {
    const access = describeAccess({
      plan: "trial",
      isPro: false,
      receiptsUsed: 2,
      createdAt: start,
      now: start,
    })
    assert.equal(trialDaysRemaining(start, start), 7)
    assert.equal(access.allowed, true)
    assert.equal(access.label, "7 pv kokeilua jäljellä • 28 / 30 kuittia")
    assert.equal(access.badge, "Kokeilu")
  })

  it("sulkee kokeilun 7 päivän tai 30 kuitin jälkeen", () => {
    const expired = describeAccess({
      plan: "trial",
      isPro: false,
      receiptsUsed: 4,
      createdAt: start,
      now: new Date(start.getTime() + 7 * 86_400_000),
    })
    assert.equal(expired.allowed, false)
    assert.equal(expired.reason, "trial_expired")

    const full = describeAccess({
      plan: "trial",
      isPro: false,
      receiptsUsed: 30,
      createdAt: start,
      now: new Date(start.getTime() + 86_400_000),
    })
    assert.equal(full.allowed, false)
    assert.equal(full.reason, "limit")
  })

  it("rajaa kuukausipaketit ja jättää Pron avoimeksi", () => {
    const small = describeAccess({
      plan: "pienyrittaja",
      isPro: true,
      receiptsUsed: 200,
      createdAt: start,
      now: start,
    })
    assert.equal(small.allowed, false)
    assert.equal(small.badge, "Pienyrittäjä")

    const open = describeAccess({
      plan: "yrittaja",
      isPro: true,
      receiptsUsed: 10,
      createdAt: start,
      now: start,
    })
    assert.equal(open.allowed, true)
    assert.equal(open.label, "Yrittäjä • 490 / 500 kuittia")

    const pro = describeAccess({
      plan: "trial",
      isPro: true,
      receiptsUsed: 900,
      createdAt: start,
      now: start,
    })
    assert.equal(pro.plan, "pro")
    assert.equal(pro.allowed, true)
    assert.equal(pro.label, "Pro • Rajaton määrä kuitteja")
  })

  it("lukee Stripe-hinnat paketeittain", () => {
    const env = {
      STRIPE_PRICE_PIENYRITTAJA: "price_small",
      STRIPE_PRICE_YRITTAJA: "price_mid",
      STRIPE_PRICE_ID: "price_legacy",
    }
    assert.equal(stripePriceId("pienyrittaja", env), "price_small")
    assert.equal(stripePriceId("pro", env), "price_legacy")
    assert.equal(stripePriceId("yrittaja", { STRIPE_PRICE_YRITTAJA: "not-a-price" }), null)
    assert.equal(planFromPriceId("price_mid", env), "yrittaja")
  })
})

describe("tiedostonimet", () => {
  it("poistaa polun ja vaaralliset merkit", () => {
    assert.equal(sanitizeFilenamePart("../../etc/passwd", "kuitti"), "etcpasswd")
    assert.equal(sanitizeFilenamePart("..\0../lasku", "kuitti"), "lasku")
    assert.equal(
      suggestedBasename({ date: "2026-03-01", vendor: "../..\0evil", amount: 1 }),
      "2026-03-01_evil_1.00",
    )
    assert.equal(sanitizeFilenamePart("CON", "kuitti"), "kuitti")
    assert.equal(sanitizeFilenamePart("Äänekosken kauppa", "kuitti"), "Äänekosken_kauppa")
  })

  it("rakentaa kirjanpitonimen ja juoksevan numeron", () => {
    const name = suggestedBasename({ date: "2026-03-01", vendor: "K-Market", amount: 12.5 })
    assert.equal(name, "2026-03-01_K-Market_12.50")
    assert.equal(applyRunningNumber(0, true, name), "001_2026-03-01_K-Market_12.50")
  })

  it("ei anna kahdelle tiedostolle samaa nimeä", () => {
    const names = buildExportNames(
      [
        { basename: "kuitti", extension: "pdf" },
        { basename: "kuitti", extension: "pdf" },
      ],
      false,
    )
    assert.deepEqual(names, ["kuitti.pdf", "kuitti-2.pdf"])
  })
})

describe("kuittijono", () => {
  it("pienentää vain yli 1,5 Mt kuvat ja rajaa pisimmän sivun 1600 pikseliin", () => {
    assert.equal(shouldResizePhoto("image/jpeg", 1_500_000), false)
    assert.equal(shouldResizePhoto("image/jpeg", Math.round(1.5 * 1024 * 1024) + 1), true)
    assert.equal(shouldResizePhoto("image/png", Math.round(1.5 * 1024 * 1024) + 1), true)
    assert.equal(shouldResizePhoto("application/pdf", 8_000_000), false)
    assert.deepEqual(fittedPhotoSize(3200, 1600), { width: 1600, height: 800 })
    assert.deepEqual(fittedPhotoSize(1200, 900), { width: 1200, height: 900 })
  })

  it("yrittää uudelleen vain verkon ja 429-, 502- ja 504-vastaukset", () => {
    assert.equal(isRetryableReceiptFailure(null, true), true)
    assert.equal(isRetryableReceiptFailure(429, false), true)
    assert.equal(isRetryableReceiptFailure(502, false), true)
    assert.equal(isRetryableReceiptFailure(504, false), true)
    assert.equal(isRetryableReceiptFailure(400, false), false)
    assert.equal(isRetryableReceiptFailure(402, false), false)
    assert.equal(isRetryableReceiptFailure(401, false), false)
  })
})

describe("csv", () => {
  it("estää kaavasyötteen ja käyttää puolipistettä", () => {
    assert.equal(csvCell('=HYPERLINK("http://evil")').startsWith(`"'=`), true)
    const csv = buildSummaryCsv([
      {
        voucher: "001",
        date: "2026-03-01",
        vendor: "=cmd",
        selite: "Toimistotarvikkeet",
        kululaji: "Ostot ja tarvikkeet",
        netAmount: 10.81,
        vatRate: "14 %",
        amount: 12.5,
        vatAmount: 1.69,
        paymentMethod: "Käteinen",
        filename: "001_kuitti.pdf",
        missingFields: ["Y-tunnus"],
      },
    ])
    assert.equal(csv.startsWith("\uFEFFTositenumero;Päivämäärä;"), true)
    assert.equal(csv.includes("Maksutapa"), true)
    assert.equal(csv.includes("Käteinen"), true)
    assert.equal(csv.includes("01.03.2026"), true)
    assert.equal(csv.includes("12,50"), true)
    assert.equal(csv.includes("1,69"), true)
    assert.equal(csv.includes("Ei"), true)
  })
})

describe("excel-yhteenveto", () => {
  it("kirjoittaa kaavat, muotoilut ja sarakeleveydet", async () => {
    const bytes = await buildSummaryWorkbook([
      {
        voucher: "001",
        date: "2024-08-15",
        vendor: '=HYPERLINK("http://evil")',
        selite: "Toimistotarvikkeet ja tulostinpaperi toimistolle",
        kululaji: "Myynti 25,5 %",
        netAmount: 10.81,
        vatRate: "24 %",
        amount: 12.5,
        vatAmount: 1.69,
        paymentMethod: "Pankkikortti",
        filename: "001_kuitti.pdf",
        missingFields: ["Y-tunnus"],
      },
    ])
    const book = new ExcelJS.Workbook()
    await book.xlsx.load(Buffer.from(bytes) as unknown as Parameters<typeof book.xlsx.load>[0])
    const sheet = book.getWorksheet("Yhteenveto")
    assert.ok(sheet)
    assert.equal(sheet.getCell("A1").value, "Tositenumero")
    assert.equal(sheet.getCell("J1").value, "Maksutapa")
    assert.equal(sheet.getCell("M1").value, "Puuttuvat tiedot")
    assert.equal(sheet.getCell("A2").value, "001")
    assert.equal(sheet.getCell("B2").value, "15.08.2024")
    assert.equal(sheet.getCell("C2").value, '=HYPERLINK("http://evil")')
    assert.equal(sheet.getCell("E2").value, "Myynti 24 %")
    assert.equal(sheet.getCell("F2").value, 10.81)
    assert.equal(sheet.getCell("F2").numFmt, '#,##0.00 "€"')
    assert.equal(sheet.getCell("G2").value, 0.24)
    assert.equal(sheet.getCell("G2").numFmt, "0.0%")
    assert.deepEqual(sheet.getCell("H2").value, { formula: "ROUND(F2*G2, 2)", result: 2.59 })
    assert.equal(sheet.getCell("H2").numFmt, '#,##0.00 "€"')
    assert.deepEqual(sheet.getCell("I2").value, { formula: "F2+H2", result: 13.4 })
    assert.equal(sheet.getCell("I2").numFmt, '#,##0.00 "€"')
    assert.equal(sheet.getCell("J2").value, "Pankkikortti")
    assert.equal(sheet.getCell("L2").value, "Ei")
    assert.equal(sheet.getCell("A3").value, null)
    assert.equal(sheet.getCell("A4").value, "YHTEENSÄ")
    assert.deepEqual(sheet.getCell("F4").value, { formula: "SUM(F2:F2)" })
    assert.deepEqual(sheet.getCell("H4").value, { formula: "SUM(H2:H2)" })
    assert.deepEqual(sheet.getCell("I4").value, { formula: "SUM(I2:I2)" })
    assert.equal(sheet.getCell("F4").numFmt, '#,##0.00 "€"')
    const headerFill = sheet.getCell("A1").fill
    assert.equal(headerFill.type, "pattern")
    if (headerFill.type === "pattern") assert.equal(headerFill.fgColor?.argb, "FF113227")
    assert.equal(sheet.getCell("A1").font?.bold, true)
    assert.equal(sheet.getCell("A1").font?.color?.argb, "FFFFFFFF")
    const stripe = sheet.getCell("B2").fill
    assert.equal(stripe.type, "pattern")
    if (stripe.type === "pattern") assert.equal(stripe.fgColor?.argb, "FFFAF8F5")
    assert.equal(sheet.views[0]?.state, "frozen")
    assert.equal(sheet.views[0]?.ySplit, 1)
    assert.equal(sheet.autoFilter, "A1:M2")
    const selite = "Toimistotarvikkeet ja tulostinpaperi toimistolle"
    assert.ok((sheet.getColumn(4).width ?? 0) >= selite.length + 5)
    assert.ok((sheet.getColumn(1).width ?? 0) >= 14)
    assert.ok((sheet.getColumn(11).width ?? 0) >= "001_kuitti.pdf".length + 5)
  })
})

describe("tiedostotyyppi", () => {
  it("tunnistaa PDF-, JPEG- ja PNG-alkutavut", () => {
    assert.equal(detectReceiptType(Uint8Array.from([0x25, 0x50, 0x44, 0x46, 0x2d])), "application/pdf")
    assert.equal(detectReceiptType(Uint8Array.from([0xff, 0xd8, 0xff, 0x00])), "image/jpeg")
    assert.equal(
      detectReceiptType(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
      "image/png",
    )
    assert.equal(detectReceiptType(Uint8Array.from([0x4d, 0x5a])), null)
  })

  it("hylkää ristiriitaisen mime-tyypin", () => {
    const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    assert.equal(resolveReceiptType(png, "application/pdf"), null)
    assert.equal(resolveReceiptType(png, "image/png"), "image/png")
    assert.equal(resolveReceiptType(png, ""), "image/png")
  })
})

describe("kuitin normalisointi", () => {
  it("täydentää puuttuvat kirjanpitokentät", () => {
    const receipt = normalizeReceipt({
      date: "2026-02-31",
      vendor: "  K-Market  ",
      amount: "12,50",
      vatAmount: null,
      missingFields: ["Y-tunnus", "<script>"],
    })
    assert.equal(receipt.date, null)
    assert.equal(receipt.vendor, "K-Market")
    assert.equal(receipt.amount, 12.5)
    assert.equal(receipt.vatAmount, null)
    assert.deepEqual(receipt.missingFields, ["päivämäärä", "ALV-erittely", "Y-tunnus"])
  })

  it("hylkää ALVin, joka on suurempi kuin loppusumma", () => {
    const receipt = normalizeReceipt({
      date: "2026-03-01",
      vendor: "Kahvila",
      amount: 10,
      vatAmount: 14,
      missingFields: [],
    })
    assert.equal(receipt.vatAmount, null)
    assert.equal(receipt.missingFields.includes("ALV-erittely"), true)
  })

  it("normalisoi selitteen, kululajin, verottoman summan ja ALV-kannan", () => {
    const receipt = normalizeReceipt({
      date: "2026-03-01",
      vendor: "Verkkokauppa",
      amount: 125.5,
      vatAmount: 25.5,
      selite: "  Tulostinpaperi  ",
      kululaji: "it ja ohjelmistot",
      veroton_summa: null,
      alv_prosentti: "25.5%",
      missingFields: [],
    })
    assert.equal(receipt.selite, "Tulostinpaperi")
    assert.equal(receipt.kululaji, "IT ja ohjelmistot")
    assert.equal(receipt.netAmount, 100)
    assert.equal(receipt.vatRate, "25,5 %")
    assert.equal(receipt.paymentMethod, "Ei mainittu")
    assert.equal(normalizeReceipt({ kululaji: "Keksitty tili" }).kululaji, null)
    assert.equal(normalizeReceipt({ kululaji: "Pienhankinnat / Kalusto" }).kululaji, "Pienhankinnat / Kalusto")
    assert.equal(normalizeReceipt({ kululaji: "myynti 25,5 %" }).kululaji, "Myynti 25,5 %")
    assert.equal(normalizeReceipt({ kululaji: "Vakuutukset ja rahoituskulut" }).kululaji, "Vakuutukset ja rahoituskulut")
    assert.equal(
      normalizeReceipt({ date: "2024-08-31", kululaji: "Myynti 25,5 %", alv_prosentti: "25,5 %" }).kululaji,
      "Myynti 24 %",
    )
    assert.equal(
      normalizeReceipt({ date: "2026-03-01", kululaji: "Tavaraostot 25,5 %", alv_prosentti: "24 %" }).kululaji,
      "Tavaraostot 24 %",
    )
    assert.equal(
      normalizeReceipt({ date: "2024-09-01", kululaji: "Palveluostot 24 %", alv_prosentti: "25,5 %" }).kululaji,
      "Palveluostot 25,5 %",
    )
    assert.equal(
      normalizeReceipt({ date: "2024-08-01", kululaji: "Myynti 14 %", alv_prosentti: "14 %" }).kululaji,
      "Myynti 14 %",
    )
    assert.equal(normalizeReceipt({ paymentMethod: "Pankkikortti" }).paymentMethod, "Pankkikortti")
    assert.equal(normalizeReceipt({ paymentMethod: "../etc/passwd" }).paymentMethod, "Ei mainittu")
  })

  it("lukee JSON-vastauksen myös koodilohkon keskeltä", () => {
    const parsed = parseModelJson('```json\n{"date":"2026-01-02","vendor":"A","amount":1,"vatAmount":0,"missingFields":[]}\n```')
    assert.equal((parsed as { vendor: string }).vendor, "A")
  })
})

describe("laskutus", () => {
  it("antaa Pro-oikeuden vain aktiiviselle ja kokeilulle", () => {
    assert.deepEqual(entitlementFromStripeStatus("active"), {
      isPro: true,
      subscriptionStatus: "active",
    })
    assert.equal(entitlementFromStripeStatus("past_due").isPro, false)
    assert.equal(clampStatus("Active!"), "active")
  })

  it("hyväksyy vain uuid- ja cus-tunnisteet", () => {
    assert.equal(isUuid("11111111-1111-4111-8111-111111111111"), true)
    assert.equal(isUuid("ei-uuid"), false)
    assert.equal(stripeCustomerId("cus_123"), "cus_123")
    assert.equal(stripeCustomerId("user_123"), null)
  })

  it("rajaa paluuosoitteen sovelluksen omaan originiiin", () => {
    assert.equal(appOrigin("https://kuitti.example"), "https://kuitti.example")
    assert.throws(() => appOrigin("javascript:alert(1)"))
    const request = new Request("https://kuitti.example/api/checkout", {
      headers: { origin: "https://evil.example" },
    })
    assert.equal(isSameOrigin(request, "https://kuitti.example"), false)
    const same = new Request("https://kuitti.example/api/checkout", {
      headers: { origin: "https://kuitti.example" },
    })
    assert.equal(isSameOrigin(same, "https://kuitti.example"), true)
    const poisoned = new Request("https://evil.example/api/checkout", {
      headers: { origin: "https://evil.example" },
    })
    assert.equal(isSameOrigin(poisoned, "https://kuitti.example"), false)
    assert.equal(safeNextPath("/tyopoyta"), "/tyopoyta")
    assert.equal(safeNextPath("//evil.example"), "/tyopoyta")
    assert.equal(safeNextPath("/%2F%2Fevil.example"), "/tyopoyta")
    assert.equal(safeNextPath("https://evil.example"), "/tyopoyta")
    assert.equal(safeNextPath("/\\evil.example"), "/tyopoyta")
  })

  it("hyväksyy saman sivuston lomakkeen ilman originia", () => {
    const request = new Request("https://kuitti.example/auth/logout", {
      method: "POST",
      headers: { "sec-fetch-site": "same-origin" },
    })
    assert.equal(isTrustedBrowserMutation(request, "https://kuitti.example"), true)
    const cross = new Request("https://kuitti.example/auth/logout", {
      method: "POST",
      headers: { origin: "https://evil.example", "sec-fetch-site": "cross-site" },
    })
    assert.equal(isTrustedBrowserMutation(cross, "https://kuitti.example"), false)
  })
})

describe("Stripe-allekirjoitus", () => {
  it("hyväksyy oikean allekirjoituksen ja hylkää väärän", () => {
    const stripe = new Stripe("sk_test_placeholder")
    const payload = JSON.stringify({
      id: "evt_test",
      object: "event",
      api_version: "2026-10-28.endive",
      created: 1_700_000_000,
      type: "checkout.session.completed",
      data: { object: { id: "cs_test" } },
      livemode: false,
      pending_webhooks: 1,
      request: { id: null, idempotency_key: null },
    })
    const secret = "whsec_test_secret"
    const header = stripe.webhooks.generateTestHeaderString({ payload, secret })
    const event = stripe.webhooks.constructEvent(payload, header, secret)
    assert.equal(event.type, "checkout.session.completed")
    assert.throws(() => stripe.webhooks.constructEvent(payload, header, "whsec_other"))
  })
})

describe("pyyntöraja", () => {
  it("sulkee kolmannen pyynnön", () => {
    clearRateLimits()
    assert.equal(takeToken("user", 2, 1_000, 10), true)
    assert.equal(takeToken("user", 2, 1_000, 11), true)
    assert.equal(takeToken("user", 2, 1_000, 12), false)
    assert.equal(takeToken("user", 2, 1_000, 2_000), true)
  })
})

describe("uutiskirje", () => {
  it("hyväksyy vain suostumuksen ja kelvollisen osoitteen", () => {
    assert.equal(hasMarketingConsent(true), true)
    assert.equal(hasMarketingConsent("on"), true)
    assert.equal(hasMarketingConsent(false), false)
    assert.equal(cleanSubscriberEmail("  A@Example.com "), "a@example.com")
    assert.equal(cleanSubscriberEmail("ei-osoite"), null)
  })
})

describe("profiilin tiedot", () => {
  it("tallentaa nimen ja normalisoi valinnaisen Y-tunnuksen", () => {
    const parsed = parseProfileDetails({
      fullName: "  Aino Aalto ",
      companyName: "  Esimerkki Oy ",
      businessId: " 1572860-0 ",
      is_pro: true,
      plan: "pro",
    })
    assert.equal(parsed.ok, true)
    if (!parsed.ok) return
    assert.deepEqual(parsed.value, {
      fullName: "Aino Aalto",
      companyName: "Esimerkki Oy",
      businessId: "1572860-0",
    })
    assert.equal("is_pro" in parsed.value, false)
  })

  it("sallii tyhjän yrityksen ja hylkää väärän Y-tunnuksen", () => {
    const empty = parseProfileDetails({ fullName: "Aino Aalto", companyName: "  ", businessId: "" })
    assert.equal(empty.ok, true)
    if (empty.ok) {
      assert.equal(empty.value.companyName, null)
      assert.equal(empty.value.businessId, null)
    }
    const bad = parseProfileDetails({ fullName: "A", companyName: "X", businessId: "2135123-5" })
    assert.equal(bad.ok, false)
    if (!bad.ok) {
      assert.equal(bad.fields.fullName, "Anna koko nimi.")
      assert.equal(bad.fields.companyName, "Anna yrityksen nimi tai jätä kenttä tyhjäksi.")
      assert.equal(bad.fields.businessId, undefined)
    }
    const format = parseProfileDetails({ fullName: "Aino Aalto", companyName: "", businessId: "12345678" })
    assert.equal(format.ok, false)
    if (!format.ok) assert.equal(format.fields.businessId, "Anna Y-tunnus muodossa 1234567-8.")
  })

  it("vaatii uuden osoitteen ja vähintään 8 merkin salasanan", () => {
    assert.deepEqual(parseNewEmail("  Uusi@Example.com ", "vanha@example.com"), {
      ok: true,
      email: "uusi@example.com",
    })
    assert.equal(parseNewEmail("vanha@example.com", "Vanha@Example.com").ok, false)
    const mismatch = parsePasswordChange("salaisuus1", "salaisuus2")
    assert.equal(mismatch.ok, false)
    if (!mismatch.ok) assert.equal(mismatch.error.includes("salaisuus"), false)
    const short = parsePasswordChange("lyhyt", "lyhyt")
    assert.equal(short.ok, false)
    const ok = parsePasswordChange("salaisuus1", "salaisuus1")
    assert.equal(ok.ok, true)
    assert.equal(mapAccountUpdateError("A user with this email address has already been registered", "email"), "Sähköpostiosoite on jo käytössä.")
    assert.equal(mapAccountUpdateError("Invalid nonce", "password"), "Koodi ei kelpaa tai se on vanhentunut.")
    assert.equal(mapAccountUpdateError("email rate limit exceeded", "email"), EMAIL_SEND_LIMIT_MESSAGE)
    assert.equal(isAuthRateLimit("over quota", 429), true)
    assert.equal(parseAuthCode("12 34 56"), "123456")
    assert.equal(parseAuthCode("12345"), null)
  })

  it("tunnistaa pelkän Google-kirjautumisen", () => {
    assert.equal(
      isGoogleOnlyAccount({ app_metadata: { provider: "google" }, identities: [{ provider: "google" }] }),
      true,
    )
    assert.equal(
      isGoogleOnlyAccount({
        app_metadata: { provider: "google" },
        identities: [{ provider: "google" }, { provider: "email" }],
      }),
      false,
    )
    assert.equal(
      isGoogleOnlyAccount({ app_metadata: { provider: "email" }, identities: [{ provider: "email" }] }),
      false,
    )
  })
})

describe("supabase-asetukset", () => {
  it("ei pidä paikkamerkkiä käyttökelpoisena", () => {
    assert.equal(
      isSupabaseConfigured("https://your-project.supabase.co", "replace-with-anon-key"),
      false,
    )
    assert.equal(
      isSupabaseConfigured(
        "https://abcd.supabase.co",
        "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.payload.signature",
      ),
      true,
    )
  })
})
