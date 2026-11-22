import { LegalDocument } from "@/components/legal-document"

export const metadata = {
  title: "Tietosuojaseloste",
  description: "KuittiVelhon tietosuojaseloste: henkilötiedot, kuittien käsittely ja rekisteröidyn oikeudet.",
}

export default function PrivacyPage() {
  return (
    <LegalDocument
      eyebrow="Laki"
      title="Tietosuojaseloste"
      updated="15.11.2026"
      intro="Tässä selosteessa kerrotaan, miten KuittiVelho käsittelee henkilötietoja EU:n yleisen tietosuoja-asetuksen (GDPR) mukaisesti. Seloste koskee palvelun käyttäjiä."
      sections={[
        {
          title: "Rekisterinpitäjä ja yhteystiedot",
          paragraphs: [
            "Rekisterinpitäjä on KuittiVelho, Y-tunnus 0000000-0. Tietosuojaa ja rekisteröidyn pyyntöjä koskevat viestit lähetetään osoitteeseen tuki@kuittivelho.fi. Sama osoite on palvelun tukikanava.",
          ],
        },
        {
          title: "Käsiteltävät henkilötiedot",
          paragraphs: [
            "Käsittelemme tilin luomiseen ja ylläpitoon tarvittavat tiedot: nimen, sähköpostiosoitteen ja kirjautumistavan. Maksullisesta tilauksesta tallennamme paketin, tilauksen tilan ja Stripen asiakastunnuksen. Lisäksi tallennamme kuukauden aikana käsiteltyjen kuittien lukumäärän, jotta käyttökiintiö voidaan laskea.",
            "Käsittelyn peruste on palvelusopimuksen täyttäminen. Laskutustietoja säilytetään myös kirjanpito- ja verolainsäädännön velvoitteiden täyttämiseksi. Tiliä ja siihen liittyviä laskutustietoja säilytetään niin kauan kuin tili on käytössä ja sen jälkeen niin kauan kuin laki edellyttää. Uutiskirjeen sähköpostiosoitetta käytetään vain uutiskirjeen lähettämiseen, ja sen voi perua tukiosoitteeseen.",
          ],
        },
        {
          title: "Kuittien ja laskujen käsittely",
          paragraphs: [
            "Kun käyttäjä lähettää kuitin tai laskun käsiteltäväksi, tiedosto välitetään salatulla yhteydellä tekoälyanalyysiin. Analyysi poimii ehdotetut kirjanpitokentät. Tiedosto paketoidaan käyttäjän omassa selaimessa ZIP-paketiksi ja Excel-tositeluetteloksi.",
            "Kuittitiedostoa ei tallenneta pysyvästi KuittiVelhon tietokantaan analyysin jälkeen. Tietokantaan jää käsiteltyjen kuittien lukumäärä, ei kuitin kuvaa, PDF:ää tai siitä luettuja rivitietoja. Käsittelyn tarkoitus on käyttäjän pyytämän palvelun tuottaminen.",
          ],
        },
        {
          title: "Tietojen luovutus ja alihankkijat",
          paragraphs: [
            "Tietoja ei myydä eikä luovuteta markkinointiin ulkopuolisille. Käsittelyssä käytetään näitä alihankkijoita: Supabase säilyttää käyttäjätilin ja käyttökiintiön EU-alueella. Google Gemini API lukee kuitin sisällön hetkellisesti tunnistusta varten. Stripe välittää maksut ja hallitsee tilausta.",
            "Gemini-tunnistus ja Stripen maksunkäsittely voivat tapahtua EU:n tai ETA-alueen ulkopuolella. Tällaisessa siirrossa noudatetaan GDPR:n suojatoimia, kuten Euroopan komission vakiosopimuslausekkeita, silloin kun siirto sitä edellyttää. Alihankkijat käsittelevät tietoja vain KuittiVelhon lukuun ja ohjeiden mukaan.",
          ],
        },
        {
          title: "Rekisteröidyn oikeudet",
          paragraphs: [
            "Käyttäjällä on oikeus tarkastaa itseään koskevat tiedot, vaatia virheellisen tiedon oikaisua ja pyytää tietojen poistamista. Käyttäjä voi myös rajoittaa käsittelyä, vastustaa sitä tai pyytää tietojen siirtoa koneluettavassa muodossa, kun oikeus näihin toimiin soveltuu.",
            "Pyyntö lähetetään osoitteeseen tuki@kuittivelho.fi. Vastaamme kuukauden kuluessa. Jos käyttäjä katsoo, ettei henkilötietojen käsittely ole lainmukaista, hänellä on oikeus tehdä valitus Tietosuojavaltuutetun toimistoon.",
          ],
        },
      ]}
    />
  )
}
