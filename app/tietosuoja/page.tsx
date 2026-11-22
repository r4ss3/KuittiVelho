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
      updated="22.11.2026"
      intro="Tässä selosteessa kerrotaan, miten KuittiVelho käsittelee henkilötietoja EU:n yleisen tietosuoja-asetuksen (GDPR) mukaisesti. Keräämme vain sen, mitä tilin, käyttökiintiön, laskutuksen ja uutiskirjeen hoitaminen edellyttää."
      sections={[
        {
          title: "Rekisterinpitäjä ja yhteystiedot",
          paragraphs: [
            "Rekisterinpitäjä on KuittiVelho. Tietosuojaa ja rekisteröidyn pyyntöjä koskevat viestit lähetetään osoitteeseen kuittivelho@gmail.com. Sama osoite on palvelun tukikanava.",
          ],
        },
        {
          title: "Käsiteltävät henkilötiedot",
          paragraphs: [
            "Tilistä tallennamme nimen, sähköpostiosoitteen ja kirjautumistavan (salasana tai Google). Profiiliin voi lisäksi tallentaa valinnaisen yrityksen nimen ja Y-tunnuksen. Käyttökiintiötä varten tallennamme kuukauden aikana käsiteltyjen kuittien lukumäärän sekä tilin luontiajan. Emme tallenna kuitin kuvaa, PDF:ää, myyjän nimeä tai kuitilta luettuja rivitietoja.",
            "Maksullisesta kuukausitilauksesta tallennamme paketin, tilauksen tilan ja Stripen asiakastunnuksen. Yrityslisenssin laskupyynnössä voidaan lisäksi antaa valinnaiset laskutustiedot: yrityksen nimi, Y-tunnus, yhteyshenkilön nimi, sähköposti, laskutustapa, verkkolaskuosoite, välittäjätunnus ja viite.",
            "Uutiskirjeeseen tallennamme vain sähköpostiosoitteen ja sen, onko tilaus peruttu. Uutiskirjeeseen liittyminen edellyttää erillistä suostumusta.",
          ],
        },
        {
          title: "Käsittelyn tarkoitus, peruste ja säilytys",
          paragraphs: [
            "Tiliä, käyttökiintiötä ja maksullista palvelua käsitellään sopimuksen täyttämiseksi. Laskutustietoja säilytetään myös kirjanpito- ja verolainsäädännön velvoitteen perusteella. Uutiskirje perustuu suostumukseen, jonka voi perua milloin tahansa.",
            "Tiliä ja käyttökiintiötä säilytetään niin kauan kuin tili on käytössä. Kun tili poistetaan, profiili poistuu. Kirjanpitolain edellyttämästä laskusta voidaan säilyttää anonymisoitu rivi ilman yhteyshenkilön nimeä ja sähköpostia niin kauan kuin laki edellyttää. Uutiskirjeosoite poistuu käytöstä heti peruutuksessa, ja rivi voidaan poistaa sen jälkeen.",
            "Kuittitiedosto käsitellään vain sen pyynnön ajan, jonka käyttäjä itse käynnistää. Tiedostoa ei kirjoiteta tietokantaan eikä tiedostovarastoon. Valmis ZIP ja Excel syntyvät käyttäjän selaimessa.",
          ],
        },
        {
          id: "evasteet",
          title: "Evästeet",
          paragraphs: [
            "Välttämättömät evästeet ovat kirjautumisen ja istunnon evästeitä. Niitä tarvitaan, jotta käyttäjä pysyy kirjautuneena ja jotta palvelu tunnistaa oman käyttökiintiön. Näitä evästeitä ei käytetä mainontaan.",
            "Valinnaisia analytiikka- tai markkinointievästeitä ei ole käytössä. Evästepalkin valinnat Hyväksy välttämättömät ja Hyväksy kaikki tallennetaan selaimen localStorage-avaimeen kuittivelho-cookie-choice. Valinnaista analytiikkaa ei kytketä, ellei siitä kerrota tässä selosteessa ja ellei käyttäjä ole valinnut Hyväksy kaikki.",
            "Google-kirjautuminen ja Stripen kassa ovat erillisiä palveluita. Niiden omat evästeet syntyvät vasta, kun käyttäjä siirtyy kyseiseen palveluun.",
          ],
        },
        {
          title: "Käsittelijät",
          paragraphs: [
            "Tietoja ei myydä eikä luovuteta markkinointirekistereihin. Käsittelijöitä ovat: Supabase (käyttäjätili ja käyttökiintiö, EU-alue), Google Gemini API (kuitin hetkellinen luku tunnistusta varten), Stripe (maksut ja kuukausitilaus) ja Vercel (palvelun verkkoisännöinti ja sivun välitys).",
            "Gemini-tunnistus, Stripen maksunkäsittely ja isännöinnin reititys voivat sisältää siirron EU:n tai ETA-alueen ulkopuolelle. Siirrossa noudatetaan GDPR:n suojatoimia, kuten Euroopan komission vakiosopimuslausekkeita, silloin kun siirto sitä edellyttää. Käsittelijät toimivat KuittiVelhon lukuun.",
          ],
        },
        {
          title: "Tekoäly",
          paragraphs: [
            "Kuitin lukeminen tuottaa ehdotuksen kirjanpitokentistä. Ehdotus ei ole automaattinen päätös, jolla olisi oikeusvaikutuksia. Käyttäjä tarkistaa jokaisen rivin ennen aineiston toimittamista kirjanpitoon tai viranomaiselle.",
          ],
        },
        {
          title: "Rekisteröidyn oikeudet",
          paragraphs: [
            "Käyttäjällä on oikeus tarkastaa itseään koskevat tiedot, vaatia virheellisen tiedon oikaisua, poistaa tiedot, rajoittaa käsittelyä, vastustaa käsittelyä ja saada tiedot siirretyksi, kun oikeus näihin toimiin soveltuu. Suostumuksen voi perua.",
            "Tilin ja siihen liittyvät henkilötiedot voi poistaa itse profiilin kohdasta Poista tili ja kaikki tiedot (/profiili). Uutiskirjeen voi perua sivulla Peru uutiskirje (/uutiskirje/peru) tai viestillä osoitteeseen kuittivelho@gmail.com.",
            "Muut pyynnöt lähetetään osoitteeseen kuittivelho@gmail.com. Vastaamme kuukauden kuluessa. Jos käyttäjä katsoo, ettei käsittely ole lainmukaista, hänellä on oikeus tehdä valitus Tietosuojavaltuutetun toimistoon.",
          ],
        },
      ]}
    />
  )
}
