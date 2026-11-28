/**
 * All interface text in English and Flemish (Belgian Dutch). Plain module, so
 * server and client components both read from it.
 */
import { parseMessagesEn, type ParseMessages } from "./parse";

export const LANGS = ["en", "nl"] as const;
export type Lang = (typeof LANGS)[number];
export const LANG_COOKIE = "lang";

export function isLang(value: unknown): value is Lang {
  return value === "en" || value === "nl";
}

/** Picks nl or en from an Accept-Language header, in the visitor's order of preference. */
export function langFromHeader(header: string | null): Lang | null {
  if (!header) return null;
  const ranked = header
    .split(",")
    .map((part) => {
      const [tag, q] = part.trim().split(";q=");
      return { primary: tag.toLowerCase().split("-")[0], q: q ? Number(q) : 1 };
    })
    .sort((a, b) => b.q - a.q);
  return (ranked.find((r) => isLang(r.primary))?.primary as Lang | undefined) ?? null;
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const en = {
  dateLocale: "en-GB",
  switchLabel: "language",
  meta: {
    site: "Jukilo: PPL Exam Prep and a free name draw for Secret Santa.",
    drawTitle: "jukilo draw: who's got who?",
    drawDesc: "Draw names for Secret Santa in a minute. Everyone gets a private link that shows only their person.",
  },
  site: {
    nameDraw: "Name draw",
    privacy: "Privacy",
    drawBody: "Draw names for Secret Santa. Everyone gets a private link to see who they drew.",
    pplBody: "Privacy policy for the PPL Exam Prep app.",
  },
  nav: {
    home: "jukilo draw, home",
    by: "by jukilo",
    myDraws: "my draws",
    start: "start a draw",
    footerBy: "a small thing by",
    privacy: "privacy",
  },
  landing: {
    goodFor: "good for",
    occasions: ["secret santa", "wichteln", "office swap", "family christmas"],
    perks: [
      "no app to install",
      "couples won't draw each other",
      "works in whatsapp",
      "free",
      "re-draw anytime",
      "nobody sees the full list",
    ],
    heroWords: ["who's", "got"],
    heroLast: "who?",
    heroBody:
      "draw names in a minute. everyone gets a private link that shows only their person. nobody sees the full list. not you, not us.",
    guests: "guests need nothing. no app, no account.",
    badge: ["free", "forever"],
    stepsTitle: ["three steps,", "zero drama"],
    steps: [
      { title: "type the names", body: "one per line. ten seconds for a family, a minute for the office." },
      {
        title: "say who can't match",
        body: "two people live together? put their names on one line. it works both ways.",
      },
      { title: "send the links", body: "drop each link in a chat. they tap, they unwrap, they keep quiet." },
    ],
    seeTitle: ["one link,", "one name"],
    seeBody:
      "this is everything someone sees when they open their link. no list, no other names, nothing to screenshot and spoil.",
    mock: {
      event: "christmas at the lake",
      hi: "hi you!",
      buying: "you're buying a gift for",
      hidden: "hidden name",
      budget: "budget",
      budgetValue: "chf 30",
      swapDay: "swap day",
      dateValue: "24 dec",
      tag: "to: ???",
    },
    faqTitle: "fair questions",
    faqs: [
      {
        q: "can the organiser peek?",
        a: "no. the names are drawn on the server. your organiser page shows who has opened their link, never who they got.",
      },
      { q: "someone lost their link", a: "your organiser page keeps every link. copy it and send it again." },
      {
        q: "what if it can't work out?",
        a: "if the exclusions make a fair draw impossible, you'll get told straight away, before anyone sees anything.",
      },
      {
        q: "does it cost anything?",
        a: "nope. no ads. only the organiser makes an account, so they can edit the draw later.",
      },
    ],
    lastCall: "the group chat is waiting",
  },
  form: {
    title: "what's it called?",
    titlePlaceholder: "christmas at the lake",
    names: "who's in?",
    namesHint: "one name per line. at least three.",
    namesPlaceholder: "one name per line",
    exclusions: "who shouldn't match?",
    exclusionsHint: "optional. two names per line with an & between them. works both ways.",
    exclusionsPlaceholder: "name & name",
    budget: "budget",
    optional: "optional",
    budgetPlaceholder: "chf 30",
    swapDay: "swap day",
    note: "a note for everyone",
    noteHint: "optional. shows on every link.",
    notePlaceholder: "wrapped gifts under the tree by 6pm",
    create: "draw the names",
    shuffling: "shuffling…",
    savedAs: "this draw will be saved under my draws for",
    findBackTitle: "find it back later (optional)",
    findBackBody: "lost the link later? with an email and password you can always open your draws again under my draws. we never send emails. it's just how we recognise you.",
    email: "your email",
    password: "pick a password",
    passwordHint: "at least 8 characters. used this before? use the same one.",
    findBackSkip: "rather not? leave it empty. you'll get a draw code instead, to write down.",
  },
  newDraw: {
    title: "start a draw",
    chip: "new draw",
    heading: ["who's", "in?"],
    notConnected:
      "the name draw isn't connected to its database yet. set SUPABASE_URL and SUPABASE_SECRET_KEY to turn it on.",
  },
  manage: {
    title: "your draw",
    chip: "names drawn",
    people: (n: number) => plural(n, "person", "people"),
    pairs: (n: number) => plural(n, "no-match pair", "no-match pairs"),
    edit: "edit draw",
    savedRedrawn: "saved, and names drawn again. send the links again to anyone who already looked.",
    saved: "saved ✓",
    bookmarkTitle: "bookmark this page",
    bookmarkBody:
      "it's your organiser link. send each person only their own link below. you can't see who got who here, and that's the point.",
    links: "the links",
    unwrapped: "unwrapped",
    hasUnwrapped: "✓ has unwrapped",
    notOpened: "not opened yet",
    startOver: "start over?",
    startOverBody:
      "re-drawing gives everyone a new person. the links stay the same, but anyone who already looked will have to look again.",
    copy: "copy link",
    copied: "copied ✓",
    shareTitle: "your secret santa",
    shareText: (name: string) => `${name}, here's who you got:`,
    confirmRedraw: "re-draw all names? everyone gets a new person.",
    redrawn: "re-drawn ✓",
    redraw: "re-draw names",
    signInHint: "want this draw under my draws? sign in with your email and password.",
    codeLabel: "your draw code",
    codeHint: "write it down or take a screenshot. lost this page? go to draw.jukilo.com, tap my draws, then 'use your draw code' and type it in.",
    signInLink: "sign in",
  },
  edit: {
    title: "edit draw",
    chip: "edit",
    heading: "tweak it",
    body: "changing the title, budget, date or note keeps everyone's person. adding or removing people, or changing who can't match, draws the names again. people who stay keep their link.",
    save: "save changes",
  },
  reveal: {
    title: "your secret santa",
    hi: (name: string) => `hi ${name}!`,
    notDrawn: "the names haven't been drawn yet. check back soon.",
    budget: "budget",
    swapDay: "swap day",
    unwrapLabel: "unwrap to see who you got",
    tap: "tap to unwrap",
    noPeeking: "check nobody's looking over your shoulder.",
    buying: "you're buying a gift for",
    keepQuiet: "keep it quiet. this link works as often as you need it.",
    wishListOf: (name: string) => `${name}'s wish list`,
    nothingYet: (name: string) => `nothing yet. ideas show up here as soon as ${name} adds some, so check back.`,
  },
  wishes: {
    title: "your wish list",
    body: "help whoever drew you. type an idea, or paste a link from bol.com, amazon or any shop. we'll add the name, and the picture when the shop lets us.",
    placeholder: "a cosy reading lamp, or paste a link",
    fetching: "fetching…",
    add: "add to my list",
    remove: (text: string) => `remove ${text}`,
    shopProduct: (shop: string) => `${shop} product`,
  },
  auth: {
    email: "email",
    password: "password",
    oneSec: "one sec…",
    signIn: "sign in",
    createAccount: "first time? make my account",
    forgot: "forgot your password? use your draw code",
    sending: "sending…",
    sendReset: "send me a reset link",
    saving: "saving…",
    saveNew: "save new password",
  },
  login: {
    title: "sign in",
    chip: "organisers",
    heading: "hey, you're back",
    body: "type the email and password you used when you made your draw. we never send emails. the people in your draw never need any of this.",
    linkExpired: "that link has expired or was already used. sign in, or ask for a new one.",
  },
  forgot: {
    title: "forgot password",
    heading: "it happens",
    body: "type your email and we'll send a link to pick a new password.",
  },
  reset: {
    title: "new password",
    heading: "fresh password",
    body: "at least 8 characters. a short sentence works great.",
  },
  find: {
    title: "find my draw",
    chip: "draw code",
    heading: "find your draw",
    body: "type the code from your organiser page. it looks like ABCD-EFGH-JKMN.",
    label: "your draw code",
    looking: "looking…",
    open: "open my draw",
    orEmail: "made your draw with an email and password?",
    orEmailLink: "sign in instead",
  },
  mine: {
    title: "my draws",
    empty: "nothing here yet",
    emptyBody: "your draws show up here once you start one.",
    startNew: "start a new draw",
    signOut: "sign out",
  },
  errors: {
    notConnected: "The name draw isn't connected to its database yet.",
    giveName: "give your draw a name.",
    checkDate: "check the date.",
    drawGone: "this draw doesn't exist any more.",
    impossible: "No valid draw exists with these exclusions. Remove an exclusion or add a participant.",
    linkGone: "this link doesn't work any more.",
    typeIdea: "type an idea or paste a link.",
    wishesOff: "wish lists aren't switched on yet. try again later.",
    wishesFull: "that's 12 wishes. delete one to add another.",
    notConfirmed: "confirm your email first. check your inbox for our link.",
    wrongPassword: "that email and password don't match.",
    shortPassword: "use at least 8 characters for your password.",
    checkEmail: "almost there. click the link we just emailed you, then come back.",
    resetSent: "if that email has an account, a reset link is on its way.",
    resetExpired: "that reset link has expired. ask for a new one.",
    badEmail: "that email doesn't look right. check it, or leave email and password empty.",
    emailTaken: "that email already has a different password. use the same password as before, or use your draw code.",
    accountFailed: "we couldn't save your email right now. leave it empty and keep your draw code instead.",
    codeUnknown: "we don't know that code. check the letters and numbers and try again.",
  },
  parse: parseMessagesEn as ParseMessages,
};

export type Dict = typeof en;

const nl: Dict = {
  dateLocale: "nl-BE",
  switchLabel: "taal",
  meta: {
    site: "Jukilo: PPL Exam Prep en gratis lootjes trekken voor Secret Santa.",
    drawTitle: "jukilo draw: wie heeft wie?",
    drawDesc: "Trek lootjes in een minuutje. Iedereen krijgt een eigen link die alleen zijn of haar persoon toont.",
  },
  site: {
    nameDraw: "Lootjes trekken",
    privacy: "Privacy",
    drawBody: "Trek lootjes voor Secret Santa of Sinterklaas. Iedereen krijgt een eigen link om te zien wie hij getrokken heeft.",
    pplBody: "Privacybeleid van de PPL Exam Prep-app (in het Engels).",
  },
  nav: {
    home: "jukilo draw, startpagina",
    by: "door jukilo",
    myDraws: "mijn lootjes",
    start: "lootjes trekken",
    footerBy: "een klein dingetje van",
    privacy: "privacy",
  },
  landing: {
    goodFor: "ideaal voor",
    occasions: ["secret santa", "sinterklaas", "op 't werk", "kerst met de familie"],
    perks: [
      "geen app nodig",
      "koppels trekken elkaar niet",
      "werkt in whatsapp",
      "gratis",
      "opnieuw trekken kan altijd",
      "niemand ziet de hele lijst",
    ],
    heroWords: ["wie", "heeft"],
    heroLast: "wie?",
    heroBody:
      "trek lootjes in een minuutje. iedereen krijgt een eigen link die alleen zijn of haar persoon toont. niemand ziet de hele lijst. jij niet, wij ook niet.",
    guests: "deelnemers hebben niks nodig. geen app, geen account.",
    badge: ["altijd", "gratis"],
    stepsTitle: ["drie stappen,", "nul drama"],
    steps: [
      { title: "typ de namen", body: "één per lijn. tien seconden voor de familie, een minuutje voor 't werk." },
      {
        title: "zeg wie elkaar niet mag trekken",
        body: "twee mensen wonen samen? zet hun namen op één lijn. dat werkt in beide richtingen.",
      },
      { title: "stuur de links", body: "zet elke link in een chat. tikken, openmaken en zwijgen." },
    ],
    seeTitle: ["één link,", "één naam"],
    seeBody:
      "meer ziet iemand niet als die zijn link opent. geen lijst, geen andere namen, niks om te screenshotten en te verklappen.",
    mock: {
      event: "kerst aan zee",
      hi: "hey jij!",
      buying: "jij koopt een cadeautje voor",
      hidden: "verborgen naam",
      budget: "budget",
      budgetValue: "€ 30",
      swapDay: "cadeautjesdag",
      dateValue: "24 dec",
      tag: "voor: ???",
    },
    faqTitle: "terechte vragen",
    faqs: [
      {
        q: "kan de organisator stiekem kijken?",
        a: "nee. de namen worden op de server getrokken. jouw organisatorpagina toont wie zijn link al geopend heeft, nooit wie wie heeft.",
      },
      { q: "iemand is zijn link kwijt", a: "op jouw organisatorpagina staan alle links. kopieer hem en stuur hem opnieuw." },
      {
        q: "en als het niet uitkomt?",
        a: "als de uitzonderingen een eerlijke trekking onmogelijk maken, hoor je dat meteen, nog voor iemand iets ziet.",
      },
      {
        q: "kost het iets?",
        a: "nee. geen reclame. alleen de organisator maakt een account, zodat die de trekking later kan aanpassen.",
      },
    ],
    lastCall: "de groepschat wacht al",
  },
  form: {
    title: "hoe heet het?",
    titlePlaceholder: "kerst aan zee",
    names: "wie doet er mee?",
    namesHint: "één naam per lijn. minstens drie.",
    namesPlaceholder: "één naam per lijn",
    exclusions: "wie mag elkaar niet trekken?",
    exclusionsHint: "optioneel. twee namen per lijn met een & ertussen. werkt in beide richtingen.",
    exclusionsPlaceholder: "naam & naam",
    budget: "budget",
    optional: "optioneel",
    budgetPlaceholder: "€ 30",
    swapDay: "cadeautjesdag",
    note: "een berichtje voor iedereen",
    noteHint: "optioneel. staat op elke link.",
    notePlaceholder: "cadeautjes ingepakt onder de boom tegen 18u",
    create: "trek de namen",
    shuffling: "aan 't schudden…",
    savedAs: "deze trekking wordt bewaard bij mijn lootjes voor",
    findBackTitle: "later terugvinden (optioneel)",
    findBackBody: "link kwijt later? met een e-mailadres en wachtwoord open je je trekkingen altijd terug via mijn lootjes. we sturen nooit mails. zo herkennen we je gewoon.",
    email: "je e-mailadres",
    password: "kies een wachtwoord",
    passwordHint: "minstens 8 tekens. al eens gebruikt? neem dan hetzelfde.",
    findBackSkip: "liever niet? laat het leeg. je krijgt dan een code om op te schrijven.",
  },
  newDraw: {
    title: "lootjes trekken",
    chip: "nieuwe trekking",
    heading: ["wie doet", "mee?"],
    notConnected:
      "de lootjes zijn nog niet verbonden met de databank. zet SUPABASE_URL en SUPABASE_SECRET_KEY om ze aan te zetten.",
  },
  manage: {
    title: "jouw trekking",
    chip: "namen getrokken",
    people: (n) => plural(n, "persoon", "mensen"),
    pairs: (n) => plural(n, "uitzondering", "uitzonderingen"),
    edit: "trekking aanpassen",
    savedRedrawn: "opgeslagen, en de namen zijn opnieuw getrokken. stuur de links opnieuw naar wie al gekeken had.",
    saved: "opgeslagen ✓",
    bookmarkTitle: "bewaar deze pagina",
    bookmarkBody:
      "dit is jouw organisatorlink. stuur iedereen alleen zijn eigen link hieronder. wie wie heeft, zie je hier niet, en dat is net de bedoeling.",
    links: "de links",
    unwrapped: "opengemaakt",
    hasUnwrapped: "✓ heeft opengemaakt",
    notOpened: "nog niet geopend",
    startOver: "opnieuw beginnen?",
    startOverBody:
      "opnieuw trekken geeft iedereen een nieuwe persoon. de links blijven dezelfde, maar wie al gekeken had, moet opnieuw kijken.",
    copy: "kopieer link",
    copied: "gekopieerd ✓",
    shareTitle: "jouw lootje",
    shareText: (name) => `${name}, hier zie je wie je getrokken hebt:`,
    confirmRedraw: "alle namen opnieuw trekken? iedereen krijgt een nieuwe persoon.",
    redrawn: "opnieuw getrokken ✓",
    redraw: "trek opnieuw",
    signInHint: "deze trekking bij mijn lootjes zetten? meld je aan met je e-mailadres en wachtwoord.",
    codeLabel: "je lootjescode",
    codeHint: "schrijf hem op of neem een screenshot. pagina kwijt? ga naar draw.jukilo.com, tik op mijn lootjes, dan op 'gebruik je lootjescode' en typ hem in.",
    signInLink: "aanmelden",
  },
  edit: {
    title: "trekking aanpassen",
    chip: "aanpassen",
    heading: "bijschaven",
    body: "titel, budget, datum of berichtje aanpassen? dan houdt iedereen zijn persoon. mensen toevoegen of weghalen, of de uitzonderingen veranderen, trekt de namen opnieuw. wie blijft, houdt zijn link.",
    save: "opslaan",
  },
  reveal: {
    title: "jouw lootje",
    hi: (name) => `hey ${name}!`,
    notDrawn: "de namen zijn nog niet getrokken. kom straks nog eens kijken.",
    budget: "budget",
    swapDay: "cadeautjesdag",
    unwrapLabel: "maak open om te zien wie je hebt",
    tap: "tik om open te maken",
    noPeeking: "kijk eerst of er niemand over je schouder meekijkt.",
    buying: "jij koopt een cadeautje voor",
    keepQuiet: "mondje dicht. deze link werkt zo vaak als je wil.",
    wishListOf: (name) => `het verlanglijstje van ${name}`,
    nothingYet: (name) =>
      `nog niks. ideetjes verschijnen hier zodra ${name} er toevoegt, dus kom later nog eens kijken.`,
  },
  wishes: {
    title: "jouw verlanglijstje",
    body: "help wie jou getrokken heeft. typ een idee, of plak een link van bol.com, amazon of eender welke winkel. wij zetten de naam erbij, en de foto als de winkel dat toelaat.",
    placeholder: "een gezellige leeslamp, of plak een link",
    fetching: "even ophalen…",
    add: "zet op mijn lijstje",
    remove: (text) => `${text} verwijderen`,
    shopProduct: (shop) => `${shop}-product`,
  },
  auth: {
    email: "e-mail",
    password: "wachtwoord",
    oneSec: "momentje…",
    signIn: "aanmelden",
    createAccount: "eerste keer? maak mijn account",
    forgot: "wachtwoord vergeten? gebruik je lootjescode",
    sending: "aan 't versturen…",
    sendReset: "stuur me een resetlink",
    saving: "aan 't opslaan…",
    saveNew: "nieuw wachtwoord opslaan",
  },
  login: {
    title: "aanmelden",
    chip: "organisatoren",
    heading: "hey, je bent terug",
    body: "typ het e-mailadres en wachtwoord dat je gebruikte toen je je trekking maakte. we sturen nooit mails. de deelnemers hebben dit allemaal niet nodig.",
    linkExpired: "die link is verlopen of al gebruikt. meld je aan, of vraag een nieuwe.",
  },
  forgot: {
    title: "wachtwoord vergeten",
    heading: "dat gebeurt",
    body: "typ je e-mailadres en we sturen je een link om een nieuw wachtwoord te kiezen.",
  },
  reset: {
    title: "nieuw wachtwoord",
    heading: "fris wachtwoord",
    body: "minstens 8 tekens. een kort zinnetje werkt prima.",
  },
  find: {
    title: "mijn trekking terugvinden",
    chip: "lootjescode",
    heading: "vind je trekking terug",
    body: "typ de code van je organisatorpagina. die ziet eruit als ABCD-EFGH-JKMN.",
    label: "je lootjescode",
    looking: "even zoeken…",
    open: "open mijn trekking",
    orEmail: "je trekking gemaakt met een e-mailadres en wachtwoord?",
    orEmailLink: "meld je dan aan",
  },
  mine: {
    title: "mijn lootjes",
    empty: "hier staat nog niks",
    emptyBody: "je trekkingen verschijnen hier zodra je er een start.",
    startNew: "nieuwe trekking starten",
    signOut: "afmelden",
  },
  errors: {
    notConnected: "De lootjes zijn nog niet verbonden met de databank.",
    giveName: "geef je trekking een naam.",
    checkDate: "kijk de datum nog eens na.",
    drawGone: "deze trekking bestaat niet meer.",
    impossible: "Met deze uitzonderingen lukt het niet. Haal er een uitzondering af of voeg iemand toe.",
    linkGone: "deze link werkt niet meer.",
    typeIdea: "typ een idee of plak een link.",
    wishesOff: "verlanglijstjes staan nog niet aan. probeer het later nog eens.",
    wishesFull: "dat zijn er 12. verwijder er eentje om een nieuwe toe te voegen.",
    notConfirmed: "bevestig eerst je e-mailadres. kijk in je inbox voor onze link.",
    wrongPassword: "dat e-mailadres en wachtwoord passen niet bij elkaar.",
    shortPassword: "gebruik minstens 8 tekens voor je wachtwoord.",
    checkEmail: "bijna klaar. klik op de link die we je net gemaild hebben en kom dan terug.",
    resetSent: "als er een account bij dat e-mailadres hoort, is er een resetlink onderweg.",
    resetExpired: "die resetlink is verlopen. vraag een nieuwe aan.",
    badEmail: "dat e-mailadres klopt niet helemaal. kijk het na, of laat e-mail en wachtwoord leeg.",
    emailTaken: "dat e-mailadres heeft al een ander wachtwoord. gebruik hetzelfde wachtwoord als vorige keer, of je lootjescode.",
    accountFailed: "we konden je e-mailadres nu niet bewaren. laat het leeg en hou je lootjescode bij.",
    codeUnknown: "die code kennen we niet. kijk de letters en cijfers na en probeer opnieuw.",
  },
  parse: {
    atLeast3: "Voeg minstens 3 deelnemers toe, één per lijn.",
    max100: "Een trekking kan maximaal 100 deelnemers hebben.",
    tooLong: (name) => `De naam "${name}…" is te lang.`,
    twice: (name) => `"${name}" staat er twee keer in. Zet er een familienaam of initiaal bij om ze uit elkaar te houden.`,
    pairFormat: (pair) => `Schrijf elke uitzondering als twee namen met een & ertussen. Kijk eens naar: "${pair}".`,
    notInList: (name) => `"${name}" staat bij de uitzonderingen, maar niet bij de deelnemers.`,
    self: (name) => `"${name}" kan niet van zichzelf uitgesloten worden.`,
  },
};

const dicts: Record<Lang, Dict> = { en, nl };

export function getDict(lang: Lang): Dict {
  return dicts[lang];
}

export function formatShortDate(date: string, t: Dict) {
  return new Date(date).toLocaleDateString(t.dateLocale, { day: "numeric", month: "short" }).toLowerCase();
}
