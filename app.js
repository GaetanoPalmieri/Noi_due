/* =========================================================
   Noi Due — spese di coppia (derivata da Bilancio 1.10.7)
   Stato persistito in localStorage, nessuna dipendenza esterna.
   ========================================================= */

const STORAGE_KEY = "noidue_v1";
const THEME_KEY = "noidue_theme";
const MESI = ["Gennaio","Febbraio","Marzo","Aprile","Maggio","Giugno","Luglio","Agosto","Settembre","Ottobre","Novembre","Dicembre"];
const MESI_BREVI = ["Gen","Feb","Mar","Apr","Mag","Giu","Lug","Ago","Set","Ott","Nov","Dic"];
const FREQ_LABEL = { weekly: "Ogni settimana", monthly: "Ogni mese", bimonthly:"Ogni 2 mesi", quarterly:"Ogni 3 mesi", semiannual:"Ogni 6 mesi", yearly: "Ogni anno" };

/* v1.48.0 — Tre tipi di lista. "kind" sostituisce l'interruttore "lista della spesa fissa"
   (restockOnExit resta allineato, così i telefoni non ancora aggiornati continuano a funzionare). */
const LIST_KINDS = {
  shopping:{emoji:"🛒",label:"Spesa",title:"Lista della spesa",desc:"I prodotti spuntati tornano da comprare."},
  list:{emoji:"🛍️",label:"Classica",title:"Cose da comprare",desc:"Cose da comprare una volta."},
  todo:{emoji:"✅",label:"To-do",title:"Cose da fare",desc:"Cose da fare, con chi e quando."},
};
/* v1.49.0 — Cose da fare che si ripetono. */
const REPEATS = { daily:"Ogni giorno", weekly:"Ogni settimana", biweekly:"Ogni 2 settimane", monthly:"Ogni mese" };
const PALETTE = ["#1F5D4C","#3AA684","#D4A83A","#A8322D","#6B7FD7","#C25B9E","#4FA8C9","#8A6A16","#5B7553","#946638","#E67E5F","#7A5CFA","#D84C7F","#159C9C","#B06428","#546E7A"];
const EMOJIS = ["🛒","🚗","💡","🏠","💊","🎬","👕","✈️","📚","🐾","☕","🍽️","🎁","💰","➕","📱","🏋️","🧾","🎓","🐶","🍔","🍕","🚌","🚆","⛽","🧾","💻","🎮","🎵","🎓","🏥","🧑‍💼","🏦","💳","🎯","🪙","📦","🔧","🌱","🎁","👶","🐱"];

/* ---------------- Utilities ---------------- */
function uid(){ return Date.now().toString(36) + Math.random().toString(36).slice(2,8); }
function pad2(n){ return String(n).padStart(2,"0"); }

/* ---------------- v1.53.0 — DIETA E RICETTE (Liste › 🥗 Dieta e ricette) ----------------
   Menu di una settimana per due persone sedentarie che vogliono mantenere il peso (stima Mifflin-St Jeor × 1,2:
   circa 2.200 kcal per la persona A, circa 1.450 per la persona B). Niente legumi, broccoli, cime di rapa, radicchio.
   1.53.0: ogni pasto del menu ha 2 alternative equivalenti (campo "alt" della ricetta); dalla ricetta si sceglie
   l'alternativa per quel giorno (scelta salvata su questo telefono, localStorage "noidue_dieta_scelte").
   Ingrediente: [nome, dose A, dose B, prodotto come va in lista Spesa]. Il contenuto è fisso (non viaggia nei dati). */
const DIETA={
  kcal:{a:2200,b:1450},
  note:"Stima per vita sedentaria, per mantenere il peso. Niente legumi, broccoli, cime di rapa e radicchio. Quando inizierete la palestra le dosi salgono.",
  settimanaTipo:["A pranzo: pasta 4 volte, riso 2, cereali 1","A cena: carne bianca 2 volte, pesce 2, uova o formaggi 2, una sera libera","Verdura a pranzo e a cena, 2-3 frutti al giorno"],
  ricette:[
    /* ---- colazione ---- */
    {id:"col-yogurt",nome:"Yogurt greco, avena e frutta",emoji:"🥣",pasto:"colazione",tempo:"3 min",alt:["col-porridge","col-toast"],
      ing:[["Yogurt greco bianco","170 g","150 g","Yogurt greco bianco 170 g"],["Fiocchi d'avena","40 g","30 g","Fiocchi d'avena 500 g"],["Frutta di stagione (mela, banana o kiwi)","1","1",""],["Caffè","1 tazzina","1 tazzina","Caffè 250 g"]],
      passi:["Versa lo yogurt in una ciotola.","Aggiungi l'avena e la frutta a pezzi.","Se vuoi più dolce, un cucchiaino di marmellata."]},
    {id:"col-latte",nome:"Latte e fette biscottate",emoji:"☕",pasto:"colazione",tempo:"3 min",alt:["col-toast","col-uova"],
      ing:[["Latte parzialmente scremato","200 ml","150 ml","Latte parzialmente scremato 1 l"],["Fette biscottate","5","3","Fette biscottate"],["Marmellata","2 cucchiaini","1 cucchiaino","Marmellata"],["Caffè","1 tazzina","1 tazzina","Caffè 250 g"]],
      passi:["Scalda il latte con il caffè.","Fette biscottate con un velo di marmellata."]},
    {id:"col-porridge",nome:"Porridge d'avena con banana",emoji:"🥣",pasto:"colazione",tempo:"8 min",alt:["col-yogurt","col-latte"],
      ing:[["Fiocchi d'avena","50 g","35 g","Fiocchi d'avena 500 g"],["Latte parzialmente scremato","200 ml","150 ml","Latte parzialmente scremato 1 l"],["Banana","1","½","Banane 1 kg"],["Cannella","1 pizzico","1 pizzico","Spezie"],["Caffè","1 tazzina","1 tazzina","Caffè 250 g"]],
      passi:["Metti avena e latte in un pentolino e cuoci 4–5 minuti a fuoco basso, mescolando.","Versa nella ciotola e aggiungi la banana a rondelle e la cannella.","Si può preparare anche al microonde: 2 minuti, mescola a metà."]},
    {id:"col-toast",nome:"Toast integrale con ricotta e miele",emoji:"🍞",pasto:"colazione",tempo:"5 min",alt:["col-yogurt","col-uova"],
      ing:[["Pane integrale","80 g","50 g","Pane integrale 800 g"],["Ricotta","80 g","60 g","Ricotta 250 g"],["Miele","1 cucchiaino","1 cucchiaino","Miele"],["Frutta di stagione","1","1",""],["Caffè","1 tazzina","1 tazzina","Caffè 250 g"]],
      passi:["Tosta il pane.","Spalma la ricotta e aggiungi un filo di miele.","Frutta a parte."]},
    {id:"col-uova",nome:"Uova strapazzate, pane e spremuta",emoji:"🍳",pasto:"colazione",tempo:"8 min",alt:["col-toast","col-latte"],
      ing:[["Uova","2","1","Uova"],["Pane integrale","60 g","40 g","Pane integrale 800 g"],["Arance per la spremuta","2","2","Arance o clementine 2 kg"],["Olio extravergine","1 cucchiaino","½ cucchiaino","Olio extravergine di oliva 1 l"],["Caffè","1 tazzina","1 tazzina","Caffè 250 g"]],
      passi:["Sbatti le uova con un pizzico di sale.","Cuocile in padella antiaderente con l'olio a fuoco basso, mescolando, per 2–3 minuti.","Servi con il pane tostato e la spremuta. Buona per il weekend."]},
    /* ---- pranzo ---- */
    {id:"pasta-tonno",nome:"Pasta al tonno e pomodorini",emoji:"🍝",pasto:"pranzo",tempo:"15 min",alt:["pasta-salmone","farro-tonno"],
      ing:[["Pasta di semola","100 g","70 g","Pasta di semola 500 g"],["Tonno al naturale","1 scatoletta (80 g)","1 scatoletta (80 g)","Tonno al naturale 80 g"],["Pomodori","150 g","120 g","Pomodori 1 kg"],["Aglio","½ spicchio","½ spicchio","Aglio"],["Olio extravergine","1 cucchiaio","1 cucchiaino","Olio extravergine di oliva 1 l"]],
      passi:["Metti a bollire l'acqua salata e cuoci la pasta.","In padella scalda l'olio con l'aglio, aggiungi i pomodori a pezzi e cuoci 5 minuti.","Spegni, togli l'aglio e aggiungi il tonno sgocciolato.","Scola la pasta al dente e saltala nel sugo. Contorno: insalata o carote crude."]},
    {id:"pasta-ragu",nome:"Pasta al ragù magro",emoji:"🍝",pasto:"pranzo",tempo:"30 min",alt:["gnocchi-pomodoro","pasta-melanzane"],
      ing:[["Pasta di semola","100 g","70 g","Pasta di semola 500 g"],["Macinato magro di manzo","100 g","70 g","Macinato magro di manzo 300 g"],["Passata di pomodoro","150 g","120 g","Passata di pomodoro 700 g"],["Cipolla e carota","¼ + ¼","¼ + ¼","Cipolle 1 kg"],["Parmigiano grattugiato","10 g","10 g","Parmigiano grattugiato 100 g"],["Olio extravergine","1 cucchiaino","1 cucchiaino","Olio extravergine di oliva 1 l"]],
      passi:["Trita cipolla e carota e falle appassire con l'olio.","Aggiungi il macinato e rosolalo a fuoco vivo.","Versa la passata, sala e cuoci 20 minuti a fuoco basso.","Condisci la pasta e aggiungi il parmigiano. Il ragù avanzato si congela."]},
    {id:"pasta-pomo-mozza",nome:"Pasta pomodoro e mozzarella",emoji:"🍅",pasto:"pranzo",tempo:"20 min",alt:["pasta-melanzane","pasta-pesto"],
      ing:[["Pasta di semola","100 g","70 g","Pasta di semola 500 g"],["Passata di pomodoro","150 g","120 g","Passata di pomodoro 700 g"],["Mozzarella","60 g","45 g","Mozzarella 125 g"],["Basilico","qualche foglia","qualche foglia",""],["Olio extravergine","1 cucchiaio","1 cucchiaino","Olio extravergine di oliva 1 l"]],
      passi:["Cuoci la passata 10 minuti con un filo d'olio, sale e basilico.","Scola la pasta, condiscila e aggiungi la mozzarella a cubetti a fuoco spento."]},
    {id:"pasta-zucchine-cotto",nome:"Pasta zucchine e prosciutto cotto",emoji:"🥒",pasto:"pranzo",tempo:"20 min",alt:["pasta-pesto","pasta-salmone"],
      ing:[["Pasta di semola","100 g","70 g","Pasta di semola 500 g"],["Zucchine","200 g","150 g","Zucchine 1,5 kg"],["Prosciutto cotto","50 g","40 g","Prosciutto cotto 300 g"],["Cipolla","¼","¼","Cipolle 1 kg"],["Parmigiano grattugiato","10 g","10 g","Parmigiano grattugiato 100 g"],["Olio extravergine","1 cucchiaio","1 cucchiaino","Olio extravergine di oliva 1 l"]],
      passi:["Appassisci la cipolla con l'olio, aggiungi le zucchine a rondelle e cuoci 10 minuti.","Unisci il prosciutto cotto a listarelle per un minuto.","Condisci la pasta e aggiungi il parmigiano."]},
    {id:"riso-pollo",nome:"Riso con pollo e verdure",emoji:"🍚",pasto:"pranzo",tempo:"25 min",alt:["cous-pollo","piadina-bresaola"],
      ing:[["Riso","90 g","65 g","Riso 1 kg"],["Petto di pollo","100 g","70 g","Petto di pollo 900 g"],["Zucchine e carote","150 g","120 g","Carote 1 kg"],["Olio extravergine","1 cucchiaio","1 cucchiaino","Olio extravergine di oliva 1 l"],["Spezie (curcuma o paprika)","1 pizzico","1 pizzico","Spezie"]],
      passi:["Cuoci il riso in acqua salata.","Taglia il pollo a cubetti e rosolalo in padella con l'olio.","Aggiungi le verdure a pezzetti e cuoci 8–10 minuti con le spezie.","Mescola con il riso scolato. Si può preparare la sera prima."]},
    {id:"pasta-salmone",nome:"Pasta salmone e zucchine",emoji:"🍝",pasto:"pranzo",tempo:"20 min",alt:["pasta-tonno","pasta-zucchine-cotto"],
      ing:[["Pasta di semola","100 g","70 g","Pasta di semola 500 g"],["Salmone affumicato","50 g","40 g","Salmone affumicato 100 g"],["Zucchine","150 g","120 g","Zucchine 1,5 kg"],["Prezzemolo","1 ciuffo","1 ciuffo",""],["Olio extravergine","1 cucchiaio","1 cucchiaino","Olio extravergine di oliva 1 l"]],
      passi:["Cuoci la pasta in acqua salata.","In padella cuoci le zucchine a cubetti con l'olio per 8 minuti.","A fuoco spento aggiungi il salmone a listarelle e il prezzemolo.","Scola la pasta, tieni un mestolo d'acqua di cottura e salta tutto insieme."]},
    {id:"farro-tonno",nome:"Insalata di farro, tonno e pomodorini",emoji:"🥗",pasto:"pranzo",tempo:"30 min",alt:["pasta-tonno","cous-pollo"],
      ing:[["Farro","90 g","65 g","Farro 500 g"],["Tonno al naturale","1 scatoletta (80 g)","1 scatoletta (80 g)","Tonno al naturale 80 g"],["Pomodori","150 g","120 g","Pomodori 1 kg"],["Olive","5","4","Olive"],["Basilico","qualche foglia","qualche foglia",""],["Olio extravergine","1 cucchiaio","1 cucchiaino","Olio extravergine di oliva 1 l"]],
      passi:["Cuoci il farro in acqua salata (20–25 minuti, 10 se è precotto) e fallo raffreddare.","Aggiungi tonno, pomodori a pezzi, olive e basilico.","Condisci con olio e sale. Si porta bene in schiscetta."]},
    {id:"cous-pollo",nome:"Cous cous con pollo e verdure",emoji:"🍲",pasto:"pranzo",tempo:"20 min",alt:["riso-pollo","farro-tonno"],
      ing:[["Cous cous","90 g","65 g","Cous cous 500 g"],["Petto di pollo","100 g","70 g","Petto di pollo 900 g"],["Zucchine","100 g","80 g","Zucchine 1,5 kg"],["Carote","80 g","60 g","Carote 1 kg"],["Olio extravergine","1 cucchiaio","1 cucchiaino","Olio extravergine di oliva 1 l"],["Spezie (curry o paprika)","1 pizzico","1 pizzico","Spezie"]],
      passi:["Versa sul cous cous lo stesso peso di acqua bollente salata, copri e aspetta 5 minuti; sgrana con la forchetta.","Rosola il pollo a cubetti con l'olio, aggiungi le verdure a dadini e le spezie e cuoci 8 minuti.","Mescola tutto con il cous cous."]},
    {id:"piadina-bresaola",nome:"Piadina bresaola, rucola e grana",emoji:"🌯",pasto:"pranzo",tempo:"5 min",alt:["riso-pollo","pasta-tonno"],
      ing:[["Piadina","1","1","Piadine"],["Bresaola","60 g","40 g","Bresaola 100 g"],["Rucola","1 manciata","1 manciata","Rucola 125 g"],["Grana a scaglie","15 g","10 g","Grana a scaglie 100 g"],["Pomodori","100 g","80 g","Pomodori 1 kg"]],
      passi:["Scalda la piadina in padella 1 minuto per lato.","Farcisci con bresaola, rucola, grana e pomodori a fette.","Piega e servi. Pranzo veloce per i giorni pieni."]},
    {id:"pasta-pesto",nome:"Pasta al pesto e pomodorini",emoji:"🌿",pasto:"pranzo",tempo:"12 min",alt:["pasta-pomo-mozza","pasta-zucchine-cotto"],
      ing:[["Pasta di semola","100 g","70 g","Pasta di semola 500 g"],["Pesto alla genovese","25 g","15 g","Pesto alla genovese 190 g"],["Pomodori","100 g","80 g","Pomodori 1 kg"],["Parmigiano grattugiato","5 g","5 g","Parmigiano grattugiato 100 g"]],
      passi:["Cuoci la pasta in acqua salata.","Scolala tenendo un cucchiaio d'acqua di cottura e mescola con il pesto fuori dal fuoco.","Aggiungi i pomodori a pezzi e il parmigiano."]},
    {id:"pasta-melanzane",nome:"Pasta alla Norma leggera",emoji:"🍆",pasto:"pranzo",tempo:"30 min",alt:["pasta-ragu","pasta-pomo-mozza"],
      ing:[["Pasta di semola","100 g","70 g","Pasta di semola 500 g"],["Melanzane","150 g","120 g","Melanzane 1 kg"],["Passata di pomodoro","150 g","120 g","Passata di pomodoro 700 g"],["Ricotta salata","15 g","10 g","Ricotta salata"],["Olio extravergine","1 cucchiaio","1 cucchiaino","Olio extravergine di oliva 1 l"],["Basilico","qualche foglia","qualche foglia",""]],
      passi:["Forno a 200 °C: melanzane a cubetti con metà dell'olio e sale per 20 minuti (non fritte).","Cuoci la passata 10 minuti con il resto dell'olio e il basilico.","Condisci la pasta con sugo e melanzane e grattugia sopra la ricotta salata."]},
    {id:"gnocchi-pomodoro",nome:"Gnocchi al pomodoro e basilico",emoji:"🥔",pasto:"pranzo",tempo:"15 min",alt:["pasta-ragu","pasta-pomo-mozza"],
      ing:[["Gnocchi di patate","250 g","180 g","Gnocchi di patate 500 g"],["Passata di pomodoro","150 g","120 g","Passata di pomodoro 700 g"],["Parmigiano grattugiato","10 g","10 g","Parmigiano grattugiato 100 g"],["Olio extravergine","1 cucchiaio","1 cucchiaino","Olio extravergine di oliva 1 l"],["Basilico","qualche foglia","qualche foglia",""]],
      passi:["Cuoci la passata 10 minuti con olio, sale e basilico.","Lessa gli gnocchi: sono pronti quando salgono a galla.","Scolali nel sugo e aggiungi il parmigiano."]},
    /* ---- cena ---- */
    {id:"pollo-limone",nome:"Pollo al limone e insalata",emoji:"🍋",pasto:"cena",tempo:"15 min",alt:["tacchino-patate","straccetti-rucola"],
      ing:[["Petto di pollo","170 g","110 g","Petto di pollo 900 g"],["Limone","½","½",""],["Insalata in busta","½ busta","½ busta","Insalata in busta"],["Pane integrale","80 g","50 g","Pane integrale 800 g"],["Olio extravergine","1 cucchiaio","1 cucchiaino","Olio extravergine di oliva 1 l"]],
      passi:["Cuoci il pollo in padella antiaderente 4–5 minuti per lato.","Sfuma con il succo di limone.","Servi con l'insalata condita con olio e sale e il pane."]},
    {id:"salmone-finocchi",nome:"Salmone al forno con finocchi",emoji:"🐟",pasto:"cena",tempo:"25 min",alt:["branzino-cartoccio","merluzzo-spinaci"],
      ing:[["Salmone","170 g","120 g","Salmone 300 g"],["Finocchi","250 g","200 g","Finocchi 1 kg"],["Pane integrale","80 g","50 g","Pane integrale 800 g"],["Olio extravergine","1 cucchiaio","1 cucchiaino","Olio extravergine di oliva 1 l"]],
      passi:["Forno a 200 °C. Finocchi a spicchi in teglia con olio e sale per 10 minuti.","Aggiungi il salmone e cuoci altri 12 minuti.","Servi con il pane."]},
    {id:"frittata-zucchine",nome:"Frittata di zucchine",emoji:"🍳",pasto:"cena",tempo:"20 min",alt:["uova-pomodoro","mozza-cotto"],
      ing:[["Uova","3","2","Uova"],["Zucchine","200 g","150 g","Zucchine 1,5 kg"],["Parmigiano grattugiato","10 g","10 g","Parmigiano grattugiato 100 g"],["Pane integrale","80 g","50 g","Pane integrale 800 g"],["Olio extravergine","1 cucchiaino","1 cucchiaino","Olio extravergine di oliva 1 l"]],
      passi:["Cuoci le zucchine a rondelle in padella con l'olio.","Sbatti le uova con parmigiano e sale e versale sulle zucchine.","Cuoci a fuoco basso con il coperchio, poi gira con un piatto. Pomodori in insalata come contorno."]},
    {id:"merluzzo-spinaci",nome:"Merluzzo in padella con spinaci",emoji:"🐟",pasto:"cena",tempo:"20 min",alt:["branzino-cartoccio","salmone-finocchi"],
      ing:[["Merluzzo surgelato","230 g","170 g","Merluzzo surgelato 400 g"],["Spinaci surgelati","250 g","200 g","Spinaci surgelati 1 kg"],["Pomodori","100 g","80 g","Pomodori 1 kg"],["Pane integrale","80 g","50 g","Pane integrale 800 g"],["Olio extravergine","1 cucchiaio","1 cucchiaino","Olio extravergine di oliva 1 l"]],
      passi:["Cuoci gli spinaci in padella con un filo d'olio e sale.","Nella stessa padella cuoci il merluzzo con i pomodorini 6–8 minuti per lato.","Servi con il pane."]},
    {id:"pollo-zucca",nome:"Pollo alla piastra con zucca al forno",emoji:"🎃",pasto:"cena",tempo:"35 min",alt:["tacchino-patate","polpette-sugo"],
      ing:[["Petto di pollo","170 g","110 g","Petto di pollo 900 g"],["Zucca","250 g","200 g","Zucca 1 kg"],["Pane integrale","80 g","50 g","Pane integrale 800 g"],["Olio extravergine","1 cucchiaio","1 cucchiaino","Olio extravergine di oliva 1 l"],["Spezie (rosmarino)","1 pizzico","1 pizzico","Spezie"]],
      passi:["Forno a 200 °C: zucca a cubetti con olio, sale e rosmarino per 25 minuti.","Cuoci il pollo sulla piastra 4–5 minuti per lato.","Servi con il pane."]},
    {id:"mozza-cotto",nome:"Mozzarella, cotto e verdure grigliate",emoji:"🧀",pasto:"cena",tempo:"10 min",alt:["bresaola-rucola","piadina-cotto"],
      ing:[["Mozzarella","125 g","100 g","Mozzarella 125 g"],["Prosciutto cotto","60 g","40 g","Prosciutto cotto 300 g"],["Verdure grigliate surgelate","200 g","150 g","Verdure grigliate surgelate 750 g"],["Pane integrale","80 g","50 g","Pane integrale 800 g"],["Olio extravergine","1 cucchiaino","1 cucchiaino","Olio extravergine di oliva 1 l"]],
      passi:["Scalda le verdure grigliate in padella o al microonde.","Servi con mozzarella, prosciutto cotto e pane."]},
    {id:"pizza",nome:"Pizza o cena fuori",emoji:"🍕",pasto:"cena",tempo:"",alt:["piadina-cotto","burger-manzo"],
      ing:[],passi:["Una sera libera a settimana: va bene una pizza. Il giorno dopo si torna al menu.","Se restate a casa, le due alternative sono cene facili e un po' più ricche del solito."]},
    {id:"tacchino-patate",nome:"Tacchino alla piastra con patate al forno",emoji:"🦃",pasto:"cena",tempo:"35 min",alt:["pollo-limone","pollo-zucca"],
      ing:[["Fesa di tacchino a fette","170 g","110 g","Fesa di tacchino 500 g"],["Patate","250 g","150 g","Patate 2 kg"],["Insalata in busta","½ busta","½ busta","Insalata in busta"],["Olio extravergine","1 cucchiaio","1 cucchiaino","Olio extravergine di oliva 1 l"],["Spezie (rosmarino)","1 pizzico","1 pizzico","Spezie"]],
      passi:["Forno a 200 °C: patate a spicchi con olio, sale e rosmarino per 30 minuti.","Cuoci il tacchino sulla piastra 2–3 minuti per lato.","Servi con l'insalata. Le patate sostituiscono il pane."]},
    {id:"straccetti-rucola",nome:"Straccetti di manzo con rucola e grana",emoji:"🥩",pasto:"cena",tempo:"10 min",alt:["pollo-limone","bresaola-rucola"],
      ing:[["Straccetti di manzo","150 g","100 g","Straccetti di manzo 400 g"],["Rucola","1 manciata","1 manciata","Rucola 125 g"],["Grana a scaglie","10 g","10 g","Grana a scaglie 100 g"],["Pane integrale","80 g","50 g","Pane integrale 800 g"],["Olio extravergine","1 cucchiaio","1 cucchiaino","Olio extravergine di oliva 1 l"]],
      passi:["Scalda bene la padella con l'olio e cuoci gli straccetti a fuoco vivo per 2–3 minuti.","Sala a fine cottura.","Servi sopra la rucola con il grana a scaglie e il pane."]},
    {id:"branzino-cartoccio",nome:"Branzino al cartoccio con zucchine",emoji:"🐟",pasto:"cena",tempo:"30 min",alt:["salmone-finocchi","merluzzo-spinaci"],
      ing:[["Filetti di branzino","200 g","150 g","Filetti di branzino 400 g"],["Zucchine","200 g","150 g","Zucchine 1,5 kg"],["Pomodori","100 g","80 g","Pomodori 1 kg"],["Limone","½","½",""],["Pane integrale","80 g","50 g","Pane integrale 800 g"],["Olio extravergine","1 cucchiaio","1 cucchiaino","Olio extravergine di oliva 1 l"]],
      passi:["Forno a 200 °C.","Su un foglio di carta forno metti zucchine a rondelle, pomodori, il pesce, olio, sale e fette di limone.","Chiudi il cartoccio e cuoci 20 minuti. Servi con il pane."]},
    {id:"uova-pomodoro",nome:"Uova al pomodoro",emoji:"🍅",pasto:"cena",tempo:"15 min",alt:["frittata-zucchine","mozza-cotto"],
      ing:[["Uova","3","2","Uova"],["Passata di pomodoro","150 g","120 g","Passata di pomodoro 700 g"],["Insalata in busta","½ busta","½ busta","Insalata in busta"],["Pane integrale","80 g","50 g","Pane integrale 800 g"],["Olio extravergine","1 cucchiaino","1 cucchiaino","Olio extravergine di oliva 1 l"],["Basilico","qualche foglia","qualche foglia",""]],
      passi:["Cuoci la passata in padella 8 minuti con olio, sale e basilico.","Fai delle conche e rompi dentro le uova.","Copri e cuoci 5–6 minuti. Servi con il pane (per la scarpetta) e l'insalata."]},
    {id:"bresaola-rucola",nome:"Bresaola, rucola, grana e pomodori",emoji:"🥗",pasto:"cena",tempo:"5 min",alt:["mozza-cotto","straccetti-rucola"],
      ing:[["Bresaola","90 g","60 g","Bresaola 100 g"],["Rucola","1 manciata","1 manciata","Rucola 125 g"],["Grana a scaglie","15 g","10 g","Grana a scaglie 100 g"],["Pomodori","150 g","100 g","Pomodori 1 kg"],["Pane integrale","80 g","50 g","Pane integrale 800 g"],["Olio extravergine","1 cucchiaio","1 cucchiaino","Olio extravergine di oliva 1 l"]],
      passi:["Disponi la bresaola nel piatto con sopra la rucola.","Aggiungi grana a scaglie, pomodori a fette, olio e limone.","Servi con il pane. Cena fredda per le sere di fretta."]},
    {id:"polpette-sugo",nome:"Polpette al sugo",emoji:"🧆",pasto:"cena",tempo:"35 min",alt:["pollo-zucca","tacchino-patate"],
      ing:[["Macinato magro di manzo","150 g","100 g","Macinato magro di manzo 300 g"],["Uova","½","½","Uova"],["Pangrattato","15 g","10 g","Pangrattato"],["Parmigiano grattugiato","10 g","5 g","Parmigiano grattugiato 100 g"],["Passata di pomodoro","150 g","120 g","Passata di pomodoro 700 g"],["Pane integrale","60 g","40 g","Pane integrale 800 g"],["Insalata in busta","½ busta","½ busta","Insalata in busta"]],
      passi:["Impasta macinato, uovo, pangrattato, parmigiano e sale; forma polpette grandi come una noce.","Scalda la passata in padella, aggiungi le polpette e cuoci 20 minuti con il coperchio, girandole a metà.","Servi con il pane e l'insalata."]},
    {id:"piadina-cotto",nome:"Piadina cotto e mozzarella",emoji:"🌯",pasto:"cena",tempo:"5 min",alt:["mozza-cotto","burger-manzo"],
      ing:[["Piadina","1","1","Piadine"],["Prosciutto cotto","60 g","40 g","Prosciutto cotto 300 g"],["Mozzarella","80 g","60 g","Mozzarella 125 g"],["Pomodori o insalata","100 g","80 g","Pomodori 1 kg"]],
      passi:["Scalda la piadina in padella.","Farcisci con cotto e mozzarella a fette, chiudi e lascia filare 1 minuto per lato.","Contorno di pomodori o insalata."]},
    {id:"burger-manzo",nome:"Hamburger di manzo con patate al forno",emoji:"🍔",pasto:"cena",tempo:"30 min",alt:["polpette-sugo","piadina-cotto"],
      ing:[["Hamburger di manzo","1 da 150 g","1 da 100 g","Hamburger di manzo"],["Patate","250 g","150 g","Patate 2 kg"],["Insalata in busta","½ busta","½ busta","Insalata in busta"],["Olio extravergine","1 cucchiaio","1 cucchiaino","Olio extravergine di oliva 1 l"]],
      passi:["Forno a 200 °C: patate a spicchi con olio e sale per 30 minuti.","Cuoci l'hamburger sulla piastra 3–4 minuti per lato.","Servi con le patate e l'insalata. Niente pane: ci sono le patate."]}
  ],
  // Lunedì … domenica: [colazione, pranzo, cena] = piatto del menu (le alternative sono nel campo "alt")
  settimana:[["col-yogurt","pasta-tonno","pollo-limone"],["col-latte","riso-pollo","salmone-finocchi"],["col-yogurt","pasta-zucchine-cotto","frittata-zucchine"],["col-latte","pasta-tonno","merluzzo-spinaci"],["col-yogurt","pasta-ragu","pollo-zucca"],["col-latte","riso-pollo","pizza"],["col-yogurt","pasta-pomo-mozza","mozza-cotto"]],
  spuntini:{a:"Metà mattina: 1 frutto + 20 g di frutta secca · Pomeriggio: 1 frutto o 1 yogurt",b:"Metà mattina: 1 frutto + 15 g di frutta secca · Pomeriggio: 1 frutto"},
  // La spesa di una settimana per il menu (quantità per due persone). Le alternative scelte aggiungono i loro prodotti.
  spesaSettimana:["2 Pasta di semola 500 g","Pane integrale 800 g","8 Yogurt greco bianco 170 g","Latte parzialmente scremato 1 l","10 Uova","Petto di pollo 900 g","Salmone 300 g","Merluzzo surgelato 400 g","Macinato magro di manzo 300 g","6 Tonno al naturale 80 g","Prosciutto cotto 300 g","3 Mozzarella 125 g","2 Passata di pomodoro 700 g","Mele 1,5 kg","Banane 1 kg","Arance o clementine 2 kg","Kiwi 500 g","2 Insalata in busta","Zucchine 1,5 kg","Pomodori 1 kg","Carote 1 kg","Zucca 1 kg","Finocchi 1 kg","Spinaci surgelati 1 kg","Verdure grigliate surgelate 750 g"]
};
const DIETA_GIORNI=["Lunedì","Martedì","Mercoledì","Giovedì","Venerdì","Sabato","Domenica"];
const DIETA_PASTI=[["colazione","☀️ Colazione"],["pranzo","🍽️ Pranzo"],["cena","🌙 Cena"]];
/* quota delle calorie del giorno per pasto e com'è fatto il piatto */
const DIETA_QUOTA={colazione:.20,pranzo:.35,cena:.30,spuntini:.15};
const DIETA_SCHEMA={colazione:"Latte o yogurt + cereali + frutta",pranzo:"Pasta, riso o cereali + proteine + verdura",cena:"Carne, pesce o uova + verdura + pane"};
let dietaTab=(()=>{ try{ return localStorage.getItem("noidue_dieta_tab")==="ricette"?"ricette":"settimana"; }catch(e){ return "settimana"; } })();
let dietaDay=(new Date().getDay()+6)%7;
let dietaQuery="", dietaFilter="tutte";
/* 1.54.0 — NF1: le scelte stanno nei dati (state.dieta.scelte {"giorno-pasto":{id,at}}) e si sincronizzano tra i due
   telefoni; per ogni pasto vince la scelta più recente. Le scelte della 1.53 (sul telefono) passano nei dati una volta. */
function dietaState(){ if(!state.dieta||typeof state.dieta!=="object") state.dieta={}; if(!state.dieta.scelte||typeof state.dieta.scelte!=="object") state.dieta.scelte={}; return state.dieta; }
function dietaMigrateLocal(){
  let o=null; try{ o=JSON.parse(localStorage.getItem("noidue_dieta_scelte")||"null"); }catch(e){}
  if(!o||typeof o!=="object") return;
  const S=dietaState(), at=new Date().toISOString(); Object.entries(o).forEach(([k,id])=>{ if(/^[0-6]-[0-2]$/.test(k)&&typeof id==="string"&&!S.scelte[k]) S.scelte[k]={id,at}; });
  try{ localStorage.removeItem("noidue_dieta_scelte"); }catch(e){}
  dietaSyncMenu(); persist();
}
function fmtInt(n){ return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,"."); }
function dietaRecipe(id){ return DIETA.ricette.find(r=>r.id===id)||null; }
function dietaKcal(pasto,who){ return Math.round(DIETA.kcal[who]*(DIETA_QUOTA[pasto]||0)/10)*10; }
/* opzioni di un pasto del menu: il piatto del menu e le sue 2 alternative */
function dietaSlotOptions(d,i){ const main=DIETA.settimana[d][i], r=dietaRecipe(main); return [main,...((r&&r.alt)||[])].filter((id,j,a)=>dietaRecipe(id)&&a.indexOf(id)===j); }
function dietaChosen(d,i){ const o=dietaSlotOptions(d,i), e=state.dieta&&state.dieta.scelte&&state.dieta.scelte[d+"-"+i], c=e&&e.id; return o.includes(c)?c:o[0]; }
function dietaSetChoice(d,i,id){
  const k=d+"-"+i;
  dietaState().scelte[k]={id,at:new Date().toISOString()};
  dietaSyncMenu(); persist();
}
/* nomi del menu scelto, nei dati: li legge la funzione notify-noidue per l'avviso delle 18 (stasera / cosa scongelare) */
function dietaSyncMenu(){
  const S=dietaState(), fzOf=r=>(r&&r.ing||[]).filter(x=>/surgelat/i.test(x[0])&&!/spinaci|verdure/i.test(x[0])).map(x=>x[0].replace(/\s*surgelat[oaie]*/i,"").trim().toLowerCase());
  const menu=DIETA.settimana.map((day,d)=>{ const r=[0,1,2].map(i=>dietaRecipe(dietaChosen(d,i))); return [r[0]?r[0].nome:"",r[1]?r[1].nome:"",r[2]?r[2].nome:"",[...new Set([...fzOf(r[1]),...fzOf(r[2])])]]; });
  if(JSON.stringify(menu)!==JSON.stringify(S.menu||null)){ S.menu=menu; S.menuAt=new Date().toISOString(); }
}
function cleanDieta(d){
  if(!d||typeof d!=="object"||Array.isArray(d)) return null;
  const iso=v=>/^\d{4}-\d{2}-\d{2}T/.test(String(v||""))?String(v).slice(0,30):"", out={}, sc={};
  if(d.scelte&&typeof d.scelte==="object") Object.entries(d.scelte).forEach(([k,v])=>{ if(/^[0-6]-[0-2]$/.test(k)&&v&&/^[a-z0-9-]{1,40}$/.test(String(v.id||""))&&iso(v.at)) sc[k]={id:String(v.id),at:iso(v.at)}; });
  if(Object.keys(sc).length) out.scelte=sc;
  if(typeof d.notify==="boolean"){ out.notify=d.notify; if(iso(d.notifyAt)) out.notifyAt=iso(d.notifyAt); }
  if(Array.isArray(d.menu)&&d.menu.length===7) { out.menu=d.menu.map(x=>Array.isArray(x)?[0,1,2].map(i=>String(x[i]||"").slice(0,80)).concat([Array.isArray(x[3])?x[3].map(s=>String(s).slice(0,40)).slice(0,4):[]]):["","","",[]]); if(iso(d.menuAt)) out.menuAt=iso(d.menuAt); }
  return Object.keys(out).length?out:null;
}
function mergeDieta(a,b){
  a=cleanDieta(a)||{}; b=cleanDieta(b)||{}; const out={}, sc={};
  [a.scelte||{},b.scelte||{}].forEach(S=>Object.entries(S).forEach(([k,v])=>{ if(!sc[k]||String(v.at)>String(sc[k].at)) sc[k]=v; }));
  if(Object.keys(sc).length) out.scelte=sc;
  const nw=("notify" in b)&&(!("notify" in a)||String(b.notifyAt||"")>=String(a.notifyAt||""))?b:a; if("notify" in nw){ out.notify=nw.notify; if(nw.notifyAt) out.notifyAt=nw.notifyAt; }
  const mw=b.menu&&(!a.menu||String(b.menuAt||"")>=String(a.menuAt||""))?b:a; if(mw.menu){ out.menu=mw.menu; if(mw.menuAt) out.menuAt=mw.menuAt; }
  return Object.keys(out).length?out:null;
}
/* giorni in cui una ricetta è il piatto del menu (Lun, Gio…) */
function dietaMenuDays(id){ const out=[]; DIETA.settimana.forEach((day,d)=>{ if(day.includes(id)) out.push(DIETA_GIORNI[d].slice(0,3)); }); return out; }
/* ricette che hanno questa come alternativa, più le sue alternative */
function dietaAltsOf(id){ const r=dietaRecipe(id); const s=new Set((r&&r.alt)||[]); DIETA.ricette.forEach(x=>{ if((x.alt||[]).includes(id)) s.add(x.id); }); s.delete(id); return [...s].filter(dietaRecipe); }
function dietaWeekLines(){
  const lines=[...DIETA.spesaSettimana];
  DIETA.settimana.forEach((day,d)=>day.forEach((def,i)=>{ const c=dietaChosen(d,i); if(c!==def){ const r=dietaRecipe(c); if(r) r.ing.forEach(x=>{ if(x[3]) lines.push(x[3]); }); } }));
  return lines;
}
function shoppingListForDiet(){ return state.lists.find(l=>listKind(l)==="shopping")||null; }
/* Mette in lista Spesa le righe che mancano (stesso nome, senza contare la quantità). Ritorna quante ne ha aggiunte. */
function dietaAddToShopping(lines){
  const l=shoppingListForDiet();
  if(!l){ showToast("Crea prima una lista 🛒 Spesa in Liste"); return -1; }
  const have=new Set(l.items.map(i=>normName(parseQty(i.text).text)));
  let n=0;
  lines.filter(Boolean).forEach(line=>{ const k=normName(parseQty(line).text); if(!k) return;
    if(have.has(k)){ const c=l.items.find(i=>!i.always&&!i.next&&normName(parseQty(i.text).text)===k); if(c){ toShopList(l,c); n++; } return; }
    have.add(k); l.items.push(toShopList(l,newListItem(line))); n++; });
  if(n){ persist(); renderCoupleLists(); if(listDetailRefresh) listDetailRefresh(); }
  return n;
}
function dietaAddedToast(n,where){ if(n<0) return; showToast(n?`🛒 ${n} ${n===1?"prodotto aggiunto":"prodotti aggiunti"} a ${where}`:"Era già tutto in lista"); }
function dietaRow(r,{badge="",slot="",cls=""}={}){
  return `<button type="button" class="dt-opt${cls?" "+cls:""}" data-dt-rec="${r.id}"${slot?` data-dt-slot="${slot}"`:""}><span class="dt-opt-em" aria-hidden="true">${r.emoji}</span><span class="dt-opt-txt">${badge}<b>${escapeHtml(r.nome)}</b>${r.tempo?`<small>⏱ ${escapeHtml(r.tempo)}</small>`:""}</span><i aria-hidden="true">›</i></button>`;
}
/* 1.58.0 — spiegazione della dieta in un pannello (pulsante i accanto al titolo) */
let dietaHowHtml="";
function openDietaInfo(){
  if(!dietaHowHtml) renderDieta();
  openSheet("tpl-chart-fullscreen",node=>{
    node.querySelector("#chartFullscreenTitle").textContent="Com'è fatta la dieta";
    node.querySelector("#chartFullscreenHelp").hidden=true;
    const body=node.querySelector("#chartFullscreenBody"); body.classList.add("dt-info-body");
    body.innerHTML=dietaHowHtml.replace(/^<details[^>]*>\s*<summary>[\s\S]*?<\/summary>/,"").replace(/<\/details>\s*$/,"");
    const nt=body.querySelector("#dietaNotify"); if(nt) nt.addEventListener("change",()=>{ const S=dietaState(); S.notify=nt.checked; S.notifyAt=new Date().toISOString(); dietaSyncMenu(); persist(); showToast(nt.checked?"🔔 Alle 18 vi arriva cosa si mangia stasera":"Avviso della cena spento"); });
  });
}
document.getElementById("dietaInfoBtn")?.addEventListener("click",openDietaInfo);
function renderDieta(){
  const box=document.getElementById("dietaBox"); if(!box) return;
  dietaMigrateLocal(); /* 1.54.0 */
  const A=personName("a"), B=personName("b"), ca=safeColor(personColor("a")), cb=safeColor(personColor("b"));
  let howOpen=true; try{ howOpen=localStorage.getItem("noidue_dieta_how")!=="0"; }catch(e){}
  const kc=(p)=>`<span class="dt-kc" style="color:${ca}">${fmtInt(dietaKcal(p,"a"))}</span><span class="dt-kc" style="color:${cb}">${fmtInt(dietaKcal(p,"b"))}</span>`;
  const how=`<details class="dt-card dt-how"${howOpen?" open":""}><summary><span>📋 Com'è fatta la dieta</span><i aria-hidden="true">⌄</i></summary>
    <div class="dt-kcal"><span style="--pc:${ca}"><b>${escapeHtml(A)}</b> ~${fmtInt(DIETA.kcal.a)} kcal/giorno</span><span style="--pc:${cb}"><b>${escapeHtml(B)}</b> ~${fmtInt(DIETA.kcal.b)} kcal/giorno</span></div>
    <div class="dt-plan" role="table" aria-label="Pasti della giornata">
      <div class="dt-plan-r dt-plan-h" role="row"><span role="columnheader">Pasto</span><span role="columnheader">kcal</span></div>
      ${[...DIETA_PASTI,["spuntini","🍎 Spuntini"]].map(([k,lbl])=>`<div class="dt-plan-r" role="row"><span role="cell"><b>${lbl}</b><small>${k==="spuntini"?"2 al giorno: frutta, frutta secca o yogurt":escapeHtml(DIETA_SCHEMA[k])}</small></span><span role="cell" class="dt-plan-k">${kc(k)}</span></div>`).join("")}
    </div>
    <ul class="dt-rules">${DIETA.settimanaTipo.map(t=>`<li>${escapeHtml(t)}</li>`).join("")}<li>Ogni pasto ha <b>2 alternative</b> equivalenti: aprite la ricetta e scegliete quella che preferite per quel giorno.</li></ul>
    <label class="dt-notify"><input type="checkbox" id="dietaNotify"${state.dieta&&state.dieta.notify?" checked":""}> 🔔 Alle 18: cosa si mangia stasera e cosa scongelare per domani<small>Arriva a tutti e due i telefoni con le notifiche attive</small></label>
    ${(()=>{ const w=dietaWeekCost(); return w>0?`<p class="dt-note dt-cost">🛒 La spesa vi costa circa <b>${balancesHidden?"••••":fmt(w)}</b> a settimana (ultime 4 settimane, prodotti con il prezzo)</p>`:""; })()}
    <p class="dt-note">${escapeHtml(DIETA.note)}</p></details>`;
  const tabs=`<div class="type-toggle dt-tabs"><button type="button" class="type-opt${dietaTab==="settimana"?" active":""}" data-dt-tab="settimana">📅 Menu della settimana</button><button type="button" class="type-opt${dietaTab==="ricette"?" active":""}" data-dt-tab="ricette">📖 Tutte le ricette</button></div>`;
  let body="";
  if(dietaTab==="settimana"){
    const today=(new Date().getDay()+6)%7;
    const nAlt=DIETA.settimana.reduce((n,day,d)=>n+day.filter((def,i)=>dietaChosen(d,i)!==def).length,0);
    body=`<div class="dt-days" role="tablist" aria-label="Giorno">${DIETA_GIORNI.map((g,i)=>`<button type="button" role="tab" class="dt-day${i===dietaDay?" on":""}${i===today?" today":""}" data-dt-day="${i}" aria-selected="${i===dietaDay}" aria-label="${g}${i===today?", oggi":""}">${g.slice(0,3)}</button>`).join("")}</div>
      <p class="dt-dayname">${DIETA_GIORNI[dietaDay]}${dietaDay===today?" · oggi":""}</p>
      ${DIETA_PASTI.map(([k,lbl],i)=>{
        const opts=dietaSlotOptions(dietaDay,i), ch=dietaChosen(dietaDay,i), def=DIETA.settimana[dietaDay][i], slot=dietaDay+"-"+i;
        const main=dietaRecipe(ch), others=opts.filter(id=>id!==ch).map(dietaRecipe);
        return `<section class="dt-slot" aria-label="${escapeHtml(lbl)}"><div class="dt-slot-h"><b>${lbl}</b><span class="dt-slot-k">${kc(k)}<small>kcal</small></span></div>
          <div class="dt-card dt-opts">${dietaRow(main,{slot,cls:"dt-main",badge:`<em class="dt-badge${ch!==def?" alt":""}">${ch===def?"Nel menu":"✓ Scelta vostra"}</em>`})}
            <p class="dt-oppure">Oppure</p>${others.map(r=>dietaRow(r,{slot})).join("")}</div></section>`;
      }).join("")}
      <section class="dt-slot"><div class="dt-slot-h"><b>🍎 Spuntini</b><span class="dt-slot-k">${kc("spuntini")}<small>kcal</small></span></div>
        <div class="dt-card dt-snack"><p><b style="color:${ca}">${escapeHtml(A)}</b> ${escapeHtml(DIETA.spuntini.a)}</p><p><b style="color:${cb}">${escapeHtml(B)}</b> ${escapeHtml(DIETA.spuntini.b)}</p></div></section>
      <button type="button" class="pill-btn dt-shopweek" id="dietaShopWeek">🛒 Spesa della settimana: controlla e metti in lista</button>
      <p class="dt-foot">${nAlt?`${nAlt} ${nAlt===1?"alternativa scelta":"alternative scelte"} <button type="button" class="dt-link" id="dietaReset">Torna al menu base</button>`:""}</p>`;
  } else {
    body=`<div class="dt-search"><input type="search" id="dietaSearch" placeholder="Cerca ricetta o ingrediente" value="${escapeHtml(dietaQuery)}" autocomplete="off" enterkeyhint="search" aria-label="Cerca ricetta o ingrediente"></div>
      <div class="dt-chips" role="group" aria-label="Pasto">${[["tutte","Tutte"],...DIETA_PASTI].map(([k,l])=>`<button type="button" class="dt-chip${dietaFilter===k?" on":""}" data-dt-filter="${k}" aria-pressed="${dietaFilter===k}">${l}</button>`).join("")}</div>
      <div id="dietaRecList"></div>`;
  }
  box.innerHTML=tabs+body; /* 1.58.0 — "Com'è fatta la dieta" si apre dal pulsante i in alto */
  dietaHowHtml=how;
  box.querySelectorAll("[data-dt-tab]").forEach(b=>b.addEventListener("click",()=>{ dietaTab=b.dataset.dtTab; try{ localStorage.setItem("noidue_dieta_tab",dietaTab); }catch(e){} renderDieta(); }));
  box.querySelectorAll("[data-dt-day]").forEach(b=>b.addEventListener("click",()=>{ dietaDay=Number(b.dataset.dtDay); renderDieta(); }));
  const shop=box.querySelector("#dietaShopWeek"); if(shop) shop.addEventListener("click",()=>openDietaShop()); /* 1.54.0 — NF2/NF3: spesa calcolata, con la dispensa */
  const rs=box.querySelector("#dietaReset"); if(rs) rs.addEventListener("click",()=>{ const S=dietaState(), at=new Date().toISOString(); DIETA.settimana.forEach((day,d)=>day.forEach((def,i)=>{ if(dietaChosen(d,i)!==def) S.scelte[d+"-"+i]={id:def,at}; })); dietaSyncMenu(); persist(); renderDieta(); showToast("Menu base ripristinato"); });
  const nt=null; if(nt) nt.addEventListener("change",()=>{ const S=dietaState(); S.notify=nt.checked; S.notifyAt=new Date().toISOString(); dietaSyncMenu(); persist(); showToast(nt.checked?"🔔 Alle 18 vi arriva cosa si mangia stasera":"Avviso della cena spento"); });
  if(dietaTab==="ricette"){
    const inp=box.querySelector("#dietaSearch");
    if(inp) inp.addEventListener("input",()=>{ dietaQuery=inp.value; renderDietaList(); });
    box.querySelectorAll("[data-dt-filter]").forEach(b=>b.addEventListener("click",()=>{ dietaFilter=b.dataset.dtFilter; box.querySelectorAll("[data-dt-filter]").forEach(x=>{ const on=x===b; x.classList.toggle("on",on); x.setAttribute("aria-pressed",String(on)); }); renderDietaList(); }));
    renderDietaList();
  }
  bindDietaRows(box);
}
function bindDietaRows(root){ root.querySelectorAll("[data-dt-rec]").forEach(b=>b.addEventListener("click",()=>{ const s=b.dataset.dtSlot; openRecipe(b.dataset.dtRec,s?s.split("-").map(Number):null); })); }
function renderDietaList(){
  const el=document.getElementById("dietaRecList"); if(!el) return;
  const q=normName(dietaQuery||"");
  const match=r=>!q||normName(r.nome).includes(q)||r.ing.some(x=>normName(x[0]).includes(q));
  const groups=DIETA_PASTI.filter(([k])=>dietaFilter==="tutte"||dietaFilter===k).map(([k,lbl])=>[lbl,DIETA.ricette.filter(r=>r.pasto===k&&match(r))]).filter(g=>g[1].length);
  el.innerHTML=groups.length?groups.map(([lbl,rs])=>`<p class="list-aisle dt-sec">${lbl} · ${rs.length}</p><div class="dt-card dt-opts">${rs.map(r=>{ const days=dietaMenuDays(r.id); return dietaRow(r,{badge:`<em class="dt-badge${days.length?"":" soft"}">${days.length?"Nel menu: "+days.join(", "):"Alternativa"}</em>`}); }).join("")}</div>`).join(""):`<p class="dt-empty">Nessuna ricetta trovata.</p>`;
  bindDietaRows(el);
}
/* slot = [giorno, pasto] quando la ricetta si apre dal menu: allora si può scegliere per quel giorno */
function openRecipe(id,slot){
  const r=dietaRecipe(id); if(!r) return;
  openSheet("tpl-recipe",(node,close)=>{
    const A=personName("a"), B=personName("b");
    node.querySelector("#recipeTitle").textContent=`${r.emoji} ${r.nome}`;
    const lines=r.ing.map(x=>x[3]).filter(Boolean);
    const sd=slot&&DIETA.settimana[slot[0]]?slot:null;
    const where=sd?`${DIETA_GIORNI[sd[0]]} · ${DIETA_PASTI[sd[1]][1].replace(/^\S+\s/,"").toLowerCase()}`:"";
    const chosen=sd?dietaChosen(sd[0],sd[1]):null;
    const alts=sd?dietaSlotOptions(sd[0],sd[1]).filter(x=>x!==id):dietaAltsOf(id);
    const pick=sd?(chosen===id?`<p class="dt-picked">✓ È il piatto di ${escapeHtml(where)}</p>`:`<button type="button" class="pill-btn dt-pick" id="recipePickBtn">✓ Scegli per ${escapeHtml(where)}</button>`):"";
    node.querySelector("#recipeBody").innerHTML=pick
      +(r.tempo?`<p class="dt-time-line">⏱ ${escapeHtml(r.tempo)} · dosi per ciascuno</p>`:"")
      +(r.ing.length?`<table class="dt-ing"><thead><tr><th>Ingrediente</th><th style="color:${safeColor(personColor("a"))}">${escapeHtml(A)}</th><th style="color:${safeColor(personColor("b"))}">${escapeHtml(B)}</th></tr></thead><tbody>${r.ing.map(x=>`<tr><td>${escapeHtml(x[0])}</td><td>${escapeHtml(x[1])}</td><td>${escapeHtml(x[2])}</td></tr>`).join("")}</tbody></table>`:"")
      +`<ol class="dt-steps">${r.passi.map(p=>`<li>${escapeHtml(p)}</li>`).join("")}</ol>`
      +(alts.length?`<p class="dt-alt-h">${sd?"Alternative per questo pasto":"Si può sostituire con"}</p><div class="dt-alt-chips">${alts.map(a=>{ const x=dietaRecipe(a); return `<button type="button" class="dt-chip" data-dt-alt="${a}">${x.emoji} ${escapeHtml(x.nome)}</button>`; }).join("")}</div>`:"");
    const pb=node.querySelector("#recipePickBtn");
    if(pb) pb.addEventListener("click",()=>{ dietaSetChoice(sd[0],sd[1],id); renderDieta(); showToast(`✓ ${r.nome} · ${where}`); close(); });
    node.querySelectorAll("[data-dt-alt]").forEach(b=>b.addEventListener("click",()=>{ const a=b.dataset.dtAlt; close(); setTimeout(()=>openRecipe(a,sd),280); }));
    const btn=node.querySelector("#recipeShopBtn");
    btn.hidden=!lines.length;
    btn.addEventListener("click",()=>{ const n=dietaAddToShopping(lines); dietaAddedToast(n,"Spesa"); if(n>=0) close(); });
  });
}

function todayISO(){ const d=new Date(); return `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`; }
/* Formato importi unico della suite (suite.js): 1.234,56 € */
function fmt(n){
  if(window.SuiteFmt) return SuiteFmt.money(n);
  const v = Math.round((n||0)*100)/100;
  return v.toLocaleString("it-IT", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + "\u00a0€";
}
function fmtSigned(n){ return (n>=0?"+":"−") + fmt(Math.abs(n)); }
/* Con il saldo nascosto le cifre dei grafici diventano pallini (non spariscono). */
function maskAmt(text,dots="••••"){ return balancesHidden ? dots : text; }
function parseAmount(str){
  if(!str) return 0;
  // legge anche "1.234,56" (punto delle migliaia) senza scambiarlo per 1,234
  const v = window.SuiteFmt ? SuiteFmt.parse(str) : parseFloat(String(str).replace(/[€\s]/g,"").replace(",","."));
  return isNaN(v) ? 0 : Math.abs(v);
}
function autoGrowAmountInput(el){
  const grow = ()=>{ el.style.width = Math.max(2, el.value.length + 1) + "ch"; };
  el.addEventListener("input", grow);
  grow();
}
function stepDateISO(iso, freq, anchorISO=iso){
  const d = new Date(iso+"T00:00:00");
  const anchor = new Date(anchorISO+"T00:00:00");
  if(freq==="weekly"){
    d.setDate(d.getDate()+7);
  } else {
    const months = freq==="yearly" ? 12 : freq==="bimonthly" ? 2 : freq==="quarterly" ? 3 : freq==="semiannual" ? 6 : 1;
    const anchorDay = anchor.getDate();
    const anchorLastDay = new Date(anchor.getFullYear(), anchor.getMonth()+1, 0).getDate();
    const anchorIsEndOfMonth = anchorDay===anchorLastDay;
    const target = new Date(d.getFullYear(), d.getMonth()+months, 1);
    const targetLastDay = new Date(target.getFullYear(), target.getMonth()+1, 0).getDate();
    target.setDate(anchorIsEndOfMonth ? targetLastDay : Math.min(anchorDay, targetLastDay));
    d.setTime(target.getTime());
  }
  return `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`;
}

/* ---------------- Default seed data ---------------- */
function seedState(){
  const accId = { a: uid(), b: uid(), joint: uid() };
  const macroId = { casa: uid(), quotidiane: uid(), insieme: uid(), trasporti: uid(), entrate: uid() };
  const C=(name,emoji,color,kind,budget,macro)=>({ id: uid(), name, emoji, color, kind, budget, macroCategoryId: macro });
  const seedGroups = defaultGroups();
  return {
    couple: { a: { name: "Persona 1", color: "#3AA684" }, b: { name: "Persona 2", color: "#C25B9E" }, defaultSplit: "half", lastGroupId: null },
    groups: seedGroups,
    lists: defaultLists(seedGroups),
    accounts: [
      { id: accId.a, name: "Persona 1", balance: 0, color: "#3AA684", owner: "a" },
      { id: accId.b, name: "Persona 2", balance: 0, color: "#C25B9E", owner: "b" },
      { id: accId.joint, name: "Cassa comune", balance: 0, color: "#D4A83A", owner: "joint" },
    ],
    macroCategories: [],
    categories: [
      C("Affitto / mutuo","🔑",PALETTE[4],"expense",null,null),
      C("Bollette","💡",PALETTE[2],"expense",null,null),
      C("Casa","🏠",PALETTE[9],"expense",null,null),
      C("Spesa","🛒",PALETTE[1],"expense",null,null),
      C("Farmacia","💊",PALETTE[3],"expense",null,null),
      C("Ristoranti","🍝",PALETTE[10],"expense",null,null),
      C("Svago","🎬",PALETTE[5],"expense",null,null),
      C("Viaggi","✈️",PALETTE[6],"expense",null,null),
      C("Regali","🎁",PALETTE[12],"expense",null,null),
      C("Trasporti","🚗",PALETTE[2],"expense",null,null),
    ],
    recurring: [],
    transactions: [],
    planned: [],
    trash: [],
    mainAccountId: accId.joint,
  };
}

/* ---------------- State load/save ---------------- */
const TRASH_MAX_ITEMS = 100;
/* v1.50.0 — Storico acquisti e cose fatte: fino a 1500 per lista (prima 400, cioè 3-4 mesi di spesa settimanale). */
const LOG_MAX = 1500;
const CORRUPT_KEY = "noidue_v1_corrotto"; // v1.50.0 — vedi load()
let loadRecovering = false, loadFailed = false, corruptSaved = true;

const TRASH_RETENTION_DAYS = 90;
const BACKUP_WARNING_DAYS = 30;
let balanceCache = new Map();
let state = load();
let balancesHidden = false; // v1.42.0: cifre visibili di default (si nascondono con l'occhio)
/* v1.50.0 — Dati del telefono illeggibili: prima l'app ripartiva vuota senza dire niente e alla prima modifica
   la sincronizzazione mandava i dati vuoti anche all'altro telefono. Ora il testo originale resta in
   "noidue_v1_corrotto", compare un avviso e la sincronizzazione riscarica la copia online prima di inviare qualcosa. */
function load(){
  let raw=null;
  try{
    raw = localStorage.getItem(STORAGE_KEY);
    if(!raw) return seedState();
    const parsed = JSON.parse(raw);
    if(!parsed || typeof parsed!=="object" || !parsed.accounts || !parsed.categories) throw new Error("formato non valido");
    return migrate(parsed);
  }catch(e){
    console.error("Dati locali non leggibili",e);
    loadRecovering = true; loadFailed = true;
    if(raw){ try{ localStorage.setItem(CORRUPT_KEY, raw); }catch(x){ corruptSaved = false; } }
    try{ // la sincronizzazione considera questo telefono "nuovo": prima scarica, poi invia
      const mk="suite_sync_meta_noidue", m=JSON.parse(localStorage.getItem(mk)||"null");
      if(m){ m.linked=false; m.dirty=false; m.remoteAt=null; localStorage.setItem(mk,JSON.stringify(m)); }
    }catch(x){}
    return seedState();
  }
}
function migrate(parsed){
  // Aggiunge le macrocategorie a stati salvati prima della loro introduzione.
  if(!Array.isArray(parsed.macroCategories)) parsed.macroCategories = [];
  parsed.macroCategories.forEach(m=>{
    if(m.budget===undefined) m.budget = null;
    if(!m.kind){
      const linked=parsed.categories.find(c=>c.macroCategoryId===m.id);
      m.kind=linked?.kind || (/entrate|stipendio/i.test(m.name)?"income":"expense");
    }
  });
  parsed.categories.forEach(c=>{ if(c.macroCategoryId===undefined) c.macroCategoryId = null; });
  if(!Array.isArray(parsed.recurring)) parsed.recurring = [];
  parsed.recurring.forEach(r=>{
    if(r.active===undefined) r.active=true;
    if(r.endDate===undefined) r.endDate="";
    if(r.maxOccurrences===undefined) r.maxOccurrences=null;
  });
  if(!Array.isArray(parsed.planned)) parsed.planned = [];
  if(!Array.isArray(parsed.trash)) parsed.trash = [];
  if(parsed.mainAccountId===undefined) parsed.mainAccountId = null;
  if(parsed.mainAccountId && !parsed.accounts.some(a=>String(a.id)===String(parsed.mainAccountId))) parsed.mainAccountId = null;
  parsed.trash = pruneTrashArray(parsed.trash);
  sanitizeLoadedState(parsed);
  sanitizeCouple(parsed);
  // I modelli rapidi sono stati sostituiti da categorie/macrocategorie: rimuovi eventuali residui.
  delete parsed.templates;
  return parsed;
}
/* v1.51.0 — F8: lo scontrino è facoltativo; se non è una foto valida o un riferimento "idb:" non c'è proprio (undefined). */
function cleanReceipt(v){ const s=String(v||""); if(/^idb:[\w-]{1,120}$/.test(s)) return s; if(/^data:image\/(jpeg|png|webp);base64,/.test(s)&&s.length<600000) return s; return undefined; }
function sanitizeLoadedState(data){
  const text=(value,max=240)=>String(value ?? "").slice(0,max);
  const id=value=>text(value,120);
  const date=(value,fallback="")=>/^\d{4}-\d{2}-\d{2}$/.test(String(value||""))?String(value):fallback;
  const amount=value=>{const n=Number(value);return Number.isFinite(n)?Math.abs(n):0;};
  const signed=value=>{const n=Number(value);return Number.isFinite(n)?n:0;};
  data.accounts=(Array.isArray(data.accounts)?data.accounts:[]).map(a=>({...a,id:id(a.id),name:text(a.name,120),balance:signed(a.balance),color:safeColor(a.color,PALETTE[0])}));
  data.mainAccountId=data.mainAccountId==null?null:id(data.mainAccountId);
  if(data.mainAccountId && !data.accounts.some(a=>a.id===data.mainAccountId)) data.mainAccountId=null;
  data.macroCategories=(Array.isArray(data.macroCategories)?data.macroCategories:[]).map(m=>({...m,id:id(m.id),name:text(m.name,120),emoji:text(m.emoji,12),color:safeColor(m.color,PALETTE[0]),kind:m.kind==="income"?"income":"expense",budget:m.budget==null?null:amount(m.budget)}));
  data.categories=(Array.isArray(data.categories)?data.categories:[]).map(c=>({...c,id:id(c.id),name:text(c.name,120),emoji:text(c.emoji,12),color:safeColor(c.color,PALETTE[0]),kind:c.kind==="income"?"income":"expense",budget:c.budget==null?null:amount(c.budget),macroCategoryId:c.macroCategoryId==null?null:id(c.macroCategoryId)}));
  data.transactions=(Array.isArray(data.transactions)?data.transactions:[]).map(t=>({...t,id:id(t.id),date:date(t.date,todayISO()),amount:amount(t.amount),type:["income","expense","transfer"].includes(t.type)?t.type:"expense",name:text(t.name,160),note:text(t.note,500),categoryId:t.categoryId==null?null:id(t.categoryId),accountId:t.accountId==null?null:id(t.accountId),toAccountId:t.toAccountId==null?null:id(t.toAccountId),recurringId:t.recurringId==null?undefined:id(t.recurringId),plannedId:t.plannedId==null?undefined:id(t.plannedId),receipt:cleanReceipt(t.receipt)}));
  const freqs=new Set(["weekly","monthly","bimonthly","quarterly","semiannual","yearly"]);
  data.recurring=(Array.isArray(data.recurring)?data.recurring:[]).map(r=>({...r,id:id(r.id),name:text(r.name,160),note:text(r.note,500),amount:amount(r.amount),type:r.type==="income"?"income":"expense",categoryId:r.categoryId==null?null:id(r.categoryId),accountId:r.accountId==null?null:id(r.accountId),freq:freqs.has(r.freq)?r.freq:"monthly",startDate:date(r.startDate,todayISO()),nextDate:date(r.nextDate,date(r.startDate,todayISO())),endDate:date(r.endDate,""),active:r.active!==false,maxOccurrences:Number.isFinite(Number(r.maxOccurrences))&&Number(r.maxOccurrences)>0?Math.floor(Number(r.maxOccurrences)):null}));
  data.planned=(Array.isArray(data.planned)?data.planned:[]).map(p=>({...p,id:id(p.id),name:text(p.name,160),note:text(p.note,500),amount:amount(p.amount),type:p.type==="income"?"income":"expense",categoryId:p.categoryId==null?null:id(p.categoryId),accountId:p.accountId==null?null:id(p.accountId),date:date(p.date,todayISO()),recurringId:p.recurringId==null?undefined:id(p.recurringId)}));
}
function pruneTrashArray(items){
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate()-TRASH_RETENTION_DAYS);
  const cutoffISO = `${cutoff.getFullYear()}-${pad2(cutoff.getMonth()+1)}-${pad2(cutoff.getDate())}`;
  return (Array.isArray(items)?items:[])
    .filter(entry=>!entry.deletedAt || String(entry.deletedAt).slice(0,10)>=cutoffISO)
    .slice(0,TRASH_MAX_ITEMS);
}
function safeSetLocalStorage(key,value,{notify=true}={}){
  try{
    localStorage.setItem(key,value);
    return true;
  }catch(err){
    console.error("Impossibile salvare in localStorage",err);
    if(notify) showToast("Spazio di archiviazione esaurito: esporta un backup e libera spazio");
    return false;
  }
}
/* v1.10.0 — Foto dei prodotti in IndexedDB.
   Prima erano dentro i dati (localStorage, ~5 MB in tutto): con molte foto lo spazio finiva e l'app
   non salvava più. Ora nei dati resta solo un riferimento "idb:<id>"; le foto stanno in IndexedDB.
   Il backup continua a contenere le foto (vengono reinserite all'esportazione). */
const PhotoStore=(()=>{
  const cache=new Map(); let dbp=null, ok=!!window.indexedDB;
  function db(){
    if(!ok) return Promise.reject(new Error("no idb"));
    if(!dbp) dbp=new Promise((res,rej)=>{ const r=indexedDB.open("noidue_photos",1); r.onupgradeneeded=()=>r.result.createObjectStore("photos"); r.onsuccess=()=>res(r.result); r.onerror=()=>{ ok=false; rej(r.error); }; });
    return dbp;
  }
  function tx(mode,fn){ return db().then(d=>new Promise((res,rej)=>{ const t=d.transaction("photos",mode), st=t.objectStore("photos"); const out=fn(st); t.oncomplete=()=>res(out&&out.result); t.onerror=()=>rej(t.error); t.onabort=()=>rej(t.error); })); }
  // v1.11.0: foto aggiunte dall'altro telefono: si scaricano dal database online la prima volta che servono.
  const pending=new Set(), failed=new Set();
  function fetchRemote(key){
    const S=window.syncNoiDue;
    if(!S||!S.coupleId||!window.SuiteSync?.signedIn||pending.has(key)||failed.has(key)) return;
    pending.add(key);
    S.downloadPhoto(`coppia/${S.coupleId}/${key}.jpg`).then(blob=>new Promise((res,rej)=>{ const r=new FileReader(); r.onload=()=>res(r.result); r.onerror=rej; r.readAsDataURL(blob); }))
      .then(data=>{ cache.set(key,data); return tx("readwrite",st=>st.put(data,key)).catch(()=>{}); })
      .then(()=>{ markUploaded(key); if(typeof listDetailRefresh==="function") listDetailRefresh(); try{ document.dispatchEvent(new CustomEvent("nd-photo",{detail:key})); }catch(e){} }) // v1.51.0 — anche per gli scontrini
      .catch(()=>failed.add(key)).finally(()=>pending.delete(key));
  }
  return {
    get available(){ return ok; },
    has(key){ return cache.has(key); },
    src(ref){ if(!ref) return ""; if(String(ref).startsWith("idb:")){ const k=ref.slice(4); if(!cache.has(k)) fetchRemote(k); return cache.get(k)||""; } return ref; },
    data(ref){ return this.src(ref); },
    put(key,dataUrl){ cache.set(key,dataUrl); return tx("readwrite",st=>st.put(dataUrl,key)); },
    async loadAll(){ const keys=await tx("readonly",st=>st.getAllKeys()); const vals=await tx("readonly",st=>st.getAll()); (keys||[]).forEach((k,i)=>cache.set(k,vals[i])); return cache.size; },
    async prune(used){ const keys=await tx("readonly",st=>st.getAllKeys()); const dead=(keys||[]).filter(k=>!used.has(k)); if(dead.length) await tx("readwrite",st=>{ dead.forEach(k=>{ st.delete(k); cache.delete(k); }); }); return dead.length; }
  };
})();
function photoSrc(ref){ return PhotoStore.src(ref); }
function allListItems(s){ return (s?.lists||[]).flatMap(l=>l.items||[]); }
/* v1.51.0 — F8: foto dello scontrino sui movimenti (campo facoltativo "receipt", come "photo" degli articoli: nei dati resta
   solo "idb:<id>", la foto sta in IndexedDB e, con la sincronizzazione, nello stesso spazio Supabase Storage delle foto
   delle liste). Questa funzione elenca tutti i "portatori" di foto: articoli (photo), movimenti e movimenti nel cestino
   (receipt). Così caricamento, pulizia, backup e invio trattano allo stesso modo le due cose. */
function photoHolders(s){
  const out=allListItems(s).map(o=>({o,f:"photo"}));
  (s?.transactions||[]).forEach(t=>{ if(t&&t.receipt) out.push({o:t,f:"receipt"}); });
  (s?.trash||[]).forEach(e=>{ if(e&&e.data&&e.data.receipt) out.push({o:e.data,f:"receipt"}); });
  return out;
}
/* Sposta in IndexedDB le foto ancora salvate dentro i dati (nuove, importate o di versioni precedenti). */
function offloadPhotos(){
  if(!PhotoStore.available) return;
  photoHolders(state).forEach(({o,f})=>{
    if(!/^data:image\//.test(String(o[f]||""))) return;
    const key=uid(), data=o[f];
    o[f]="idb:"+key;
    PhotoStore.put(key,data).catch(()=>{ // IndexedDB non disponibile: la foto torna nei dati
      photoHolders(state).forEach(h=>{ if(h.o[h.f]==="idb:"+key) h.o[h.f]=data; }); safeSetLocalStorage(STORAGE_KEY, JSON.stringify(state));
    });
  });
}
/* Copia dei dati con le foto dentro (per backup e confronti). */
function stateWithPhotos(s){
  const c=JSON.parse(JSON.stringify(s));
  photoHolders(c).forEach(({o,f})=>{ if(String(o[f]||"").startsWith("idb:")) o[f]=PhotoStore.data(o[f])||(f==="receipt"?o[f]:""); }); // scontrino non ancora scaricato: resta il riferimento
  return c;
}
function persist(){
  balanceCache.clear();
  offloadPhotos();
  state.updatedAt=new Date().toISOString();
  state.trash = pruneTrashArray(state.trash);
  // v1.50.0 — se la copia dei dati illeggibili non è stata salvata a parte, non la si sovrascrive
  const ok=corruptSaved ? safeSetLocalStorage(STORAGE_KEY, JSON.stringify(state)) : true;

  if(ok && window.syncNoiDue) syncNoiDue.changed();
  return ok;
}
function toggleBalances(){balancesHidden=!balancesHidden;safeSetLocalStorage("noidue_hide_balances",balancesHidden?"1":"0",{notify:false});renderAll();}
function moveToTrash(kind, item){
  if(!Array.isArray(state.trash)) state.trash=[];
  state.trash.unshift({id:uid(),kind,data:JSON.parse(JSON.stringify(item)),deletedAt:todayISO()});
  state.trash=pruneTrashArray(state.trash);
}
function restoreTrashItem(trashId){
  const entry=state.trash.find(x=>x.id===trashId); if(!entry) return false;
  if(entry.kind==="transaction") state.transactions.push(entry.data);
  if(entry.kind==="planned") state.planned.push(entry.data);
  if(entry.kind==="recurring") state.recurring.push(entry.data);
  state.trash=state.trash.filter(x=>x.id!==trashId);
  /* v1.50.0 — La voce del cestino viene segnata come eliminata: così il cestino dell'altro telefono,
     unito con la sincronizzazione, non fa sparire di nuovo il movimento appena ripristinato. */
  markDeleted(trashId);
  sanitizeLoadedState(state);
  if(entry.kind==="recurring") refreshRecurringTransactions(String(entry.data.id));
  persist();renderAll();
  return true;
}

/* ---------------- Tema (chiaro/scuro/sistema) ---------------- */
const systemDarkMQ = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
function effectiveTheme(mode){
  if(mode==="system") return (systemDarkMQ && systemDarkMQ.matches) ? "dark" : "light";
  return mode;
}
function applyTheme(mode){
  const theme = effectiveTheme(mode);
  document.documentElement.setAttribute("data-theme", theme);
  const themeMeta=document.querySelector('meta[name="theme-color"]');
  if(themeMeta) themeMeta.setAttribute("content", theme==="dark" ? "#12181F" : "#F1F2ED");
  document.querySelectorAll("#themeModeToggle .type-opt").forEach(opt=>{
    opt.classList.toggle("active", opt.dataset.themeMode===mode);
  });
}
let currentThemeMode = localStorage.getItem(THEME_KEY) || "system";
applyTheme(currentThemeMode);
if(systemDarkMQ){
  systemDarkMQ.addEventListener("change", ()=>{
    if(currentThemeMode==="system") applyTheme(currentThemeMode);
  });
}

/* ---------------- View / month state ---------------- */
const now = new Date();
let viewYear = now.getFullYear();
let viewMonth = now.getMonth(); // 0-indexed
let activeView = "home";
let txFilter = "all";
let txSearchQuery="", txDateFrom="", txDateTo="";
let ndBubM=null, ndStM=null, ndStMode="cat"; /* v1.46.0 — Analisi a bolle */
const TX_PAGE_SIZE=50;
let txVisibleLimit=TX_PAGE_SIZE;
let txSearchTimer=null;
let viewDay = now.getDate();
/* v1.50.0 — La Home parte dal mese corrente (prima "Tutti i movimenti", con una cifra che cresceva all'infinito e
   senza il confronto con il mese prima). Il telefono ricorda l'ultima scelta tra "mese" e "da sempre". */
const HOME_PERIOD_KEY="noidue_home_period";
function homePeriodPref(){ try{ return localStorage.getItem(HOME_PERIOD_KEY)==="all"?"all":"month"; }catch(e){ return "month"; } }
const periodModes = {home:homePeriodPref(), recurring:"month", stats:"month", transactions:"all", rpall:"month"};
function selectedDate(){return `${viewYear}-${pad2(viewMonth+1)}-${pad2(viewDay)}`;}
/* v1.7.0 — Periodo: mese intero, singolo giorno oppure intervallo di giorni (anche tra mesi diversi). */
let periodRange={from:null,to:null};
function periodBounds(view){
  const mode=periodModes[view]||"month";
  if(mode==="all") return {from:"0000-01-01",to:"9999-12-31"};
  if(mode==="day"){const d=selectedDate();return {from:d,to:d};}
  if(mode==="range" && periodRange.from && periodRange.to) return {from:periodRange.from,to:periodRange.to};
  return {from:`${viewYear}-${pad2(viewMonth+1)}-01`,to:`${viewYear}-${pad2(viewMonth+1)}-${pad2(new Date(viewYear,viewMonth+1,0).getDate())}`};
}
function inPeriod(view,iso){ if(!iso) return false; const b=periodBounds(view); return iso>=b.from && iso<=b.to; }
function shortDate(iso,withYear=false){const d=new Date(iso+"T00:00:00");return `${d.getDate()} ${MESI_BREVI[d.getMonth()].toLowerCase()}${withYear?" "+d.getFullYear():""}`;}
function periodLabel(view){
  const mode=periodModes[view]||"month";
  if(mode==="all") return "Tutti i movimenti";
  if(mode==="day"){const d=new Date(selectedDate()+"T00:00:00");const wd=["Dom","Lun","Mar","Mer","Gio","Ven","Sab"][d.getDay()];return `${wd} ${d.getDate()} ${MESI[d.getMonth()].toLowerCase()} ${d.getFullYear()}`;}
  if(mode==="range" && periodRange.from){
    const a=new Date(periodRange.from+"T00:00:00"), b=new Date(periodRange.to+"T00:00:00");
    if(a.getFullYear()===b.getFullYear() && a.getMonth()===b.getMonth()) return `${a.getDate()}–${b.getDate()} ${MESI[a.getMonth()].toLowerCase()} ${a.getFullYear()}`;
    return `${shortDate(periodRange.from,a.getFullYear()!==b.getFullYear())} – ${shortDate(periodRange.to,true)}`;
  }
  return `${MESI[viewMonth]} ${viewYear}`;
}
function periodSubLabel(view){const m=periodModes[view]||"month";return m==="all"?"Filtra per mese o giorno":m==="day"?"Solo questo giorno":m==="range"?"Periodo scelto":"Tutto il mese";}
function periodTx(view){
  if(periodModes[view]==="all") return state.transactions.slice();
  if((periodModes[view]||"month")==="month") return monthTx();
  return state.transactions.filter(t=>inPeriod(view,t.date));
}

/* ---------------- Noi Due — logica di coppia ----------------
   Ogni conto appartiene a una persona ("a", "b") o è "joint" (comune).
   Una spesa pagata da un conto personale si divide con t.split:
     half = a metà · pct = percentuale (pctA = quota di A) · other = tutto all'altro · personal = solo chi paga.
   Le spese dal conto comune non creano debiti. Un trasferimento tra conti di persone diverse è un rimborso.
   Saldo di coppia > 0: B deve ad A. */
// Funzione (non const): sanitizeCouple gira già durante load(), prima che le const più in basso esistano.
function coupleDefaults(){ return {a:{name:"Persona 1",color:"#3AA684"},b:{name:"Persona 2",color:"#C25B9E"},defaultSplit:"half"}; }
function sanitizeCouple(data){
  const c=data.couple&&typeof data.couple==="object"?data.couple:{};
  const COUPLE_DEFAULT=coupleDefaults();
  const person=(p,def)=>{ const ib=String(p?.iban||"").replace(/\s+/g,"").toUpperCase(); return {name:String(p?.name||def.name).trim().slice(0,24)||def.name,color:safeColor(p?.color,def.color),...(/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(ib)?{iban:ib}:{})}; }; /* 1.54.0 — NF6: IBAN facoltativo per i rimborsi */
  data.couple={a:person(c.a,COUPLE_DEFAULT.a),b:person(c.b,COUPLE_DEFAULT.b),defaultSplit:c.defaultSplit==="personal"?"personal":"half",lastGroupId:c.lastGroupId?String(c.lastGroupId):null,onboarded:!!c.onboarded};
  (data.accounts||[]).forEach(a=>{ if(!["a","b","joint"].includes(a.owner)) a.owner="joint"; });
  if(["a","b","joint"].includes(c.lastPayer)) data.couple.lastPayer=c.lastPayer;
  { const sa=Math.round(Number(c.settleAlert)||0); if(sa>0) data.couple.settleAlert=Math.min(100000,sa); } // v1.49.0 — soglia del rimborso
  // Noi Due 1.4.0: niente conti. Ci sono solo tre "pagatori": persona 1, persona 2 e cassa comune.
  // I conti in più di una stessa persona vengono uniti; i giroconti tra di loro spariscono.
  if(!Array.isArray(data.accounts)) data.accounts=[];
  const canon={};
  ["a","b","joint"].forEach(o=>{ const first=data.accounts.find(a=>a.owner===o); if(first) canon[o]=first.id; else { const acc={id:uid(),name:"",balance:0,color:"#D4A83A",owner:o}; data.accounts.push(acc); canon[o]=acc.id; } });
  const remap={}; data.accounts.forEach(a=>{ if(canon[a.owner]!==a.id) remap[a.id]=canon[a.owner]; });
  if(Object.keys(remap).length){
    const m=id=>remap[id]||id;
    ["transactions","recurring","planned"].forEach(k=>{ data[k]=(data[k]||[]).map(t=>({...t,accountId:m(t.accountId),toAccountId:t.toAccountId?m(t.toAccountId):t.toAccountId})).filter(t=>!(t.type==="transfer"&&t.accountId===t.toAccountId)); });
    if(data.mainAccountId) data.mainAccountId=m(data.mainAccountId);
  }
  data.accounts=["a","b","joint"].map(o=>{ const acc=data.accounts.find(a=>a.id===canon[o]); return {...acc,owner:o,name:o==="joint"?"Cassa comune":data.couple[o].name,color:o==="joint"?"#D4A83A":data.couple[o].color}; });
  data.mainAccountId=canon.joint;
  // Gruppi (Casa, Spese di coppia, …): ognuno ha il suo saldo; il totale è la somma.
  data.groups=(Array.isArray(data.groups)?data.groups:[]).filter(g=>g&&g.id).map(g=>({id:String(g.id).slice(0,120),name:String(g.name||"Gruppo").slice(0,40),emoji:cleanEmoji(String(g.emoji||"👥"))||"👥",color:safeColor(g.color,PALETTE[4]),defaultSplit:g.defaultSplit==="personal"?"personal":"half"}));
  if(!data.groups.length) data.groups=defaultGroups();
  const ids=new Set(data.groups.map(g=>g.id));
  const fallback=(data.groups.find(g=>/coppia/i.test(g.name))||data.groups[0]).id;
  [...(data.transactions||[]),...(data.recurring||[]),...(data.planned||[])].forEach(t=>{ if(t.groupId!=null && !ids.has(t.groupId)) t.groupId=fallback; if(t.groupId==null && t.type!=="transfer") t.groupId=fallback; });
  (data.transactions||[]).forEach(t=>{ if(t.settleAlloc){ Object.keys(t.settleAlloc).forEach(k=>{ if(!ids.has(k)){ t.settleAlloc[fallback]=(t.settleAlloc[fallback]||0)+t.settleAlloc[k]; delete t.settleAlloc[k]; } }); } });
  if(data.couple.lastGroupId && !ids.has(data.couple.lastGroupId)) data.couple.lastGroupId=null;
  // Noi Due 1.5.0: solo categorie di spesa, senza macrocategorie né budget.
  const usedCat=new Set([...(data.transactions||[]),...(data.recurring||[]),...(data.planned||[])].map(t=>t.categoryId));
  data.macroCategories=[];
  data.categories=(data.categories||[]).filter(c=>c.kind!=="income"||usedCat.has(c.id)).map(c=>({...c,macroCategoryId:null,budget:Number(c.budget)>0?Math.min(1000000,Math.round(Number(c.budget)*100)/100):null}));
  // Liste della spesa / cose da comprare.
  if(!Array.isArray(data.lists)) data.lists=defaultLists(data.groups);
  data.lists=data.lists.filter(l=>l&&l.id).map(l=>({id:String(l.id).slice(0,120),name:String(l.name||"Lista").slice(0,40),emoji:cleanEmoji(String(l.emoji||"🛒"))||"🛒",groupId:ids.has(l.groupId)?l.groupId:fallback,
    items:(Array.isArray(l.items)?l.items:[]).filter(i=>i&&i.id).map(i=>({id:String(i.id).slice(0,120),text:String(i.text||"").slice(0,120),price:Number.isFinite(Number(i.price))&&Number(i.price)>0?Math.round(Number(i.price)*100)/100:null,done:!!i.done,
      code:String(i.code||"").replace(/[^0-9A-Za-z-]/g,"").slice(0,32),image:/^https:\/\//.test(String(i.image||""))?String(i.image).slice(0,500):"",url:/^https:\/\//.test(String(i.url||""))?String(i.url).slice(0,500):"",
      photo:/^data:image\/(jpeg|png|webp);base64,/.test(String(i.photo||""))&&String(i.photo).length<300000?String(i.photo):/^idb:[\w-]{1,120}$/.test(String(i.photo||""))?String(i.photo):"",
      always:!!i.always,next:!!i.next&&!i.always,oneOff:!!i.oneOff&&!!i.next&&!i.always,size:normSize(i.size),qty:Math.min(99,Math.max(1,Math.round(Number(i.qty)||1))),aisle:typeof i.aisle==="string"?i.aisle.slice(0,20):"",forWhom:["a","b"].includes(i.forWhom)?i.forWhom:"both",addedBy:["a","b"].includes(i.addedBy)?i.addedBy:"",via:typeof i.via==="string"?i.via.slice(0,20):"",counted:/^\d{4}-\d{2}-\d{2}$/.test(String(i.counted||""))?String(i.counted):"",boughtAt:/^\d{4}-\d{2}-\d{2}T[\d:.]+Z?$/.test(String(i.boughtAt||""))?String(i.boughtAt):"",due:/^\d{4}-\d{2}-\d{2}$/.test(String(i.due||""))?String(i.due):"",doneBy:["a","b"].includes(i.doneBy)?i.doneBy:"",repeat:["daily","weekly","biweekly","monthly"].includes(i.repeat)?i.repeat:"",lastDone:/^\d{4}-\d{2}-\d{2}T/.test(String(i.lastDone||""))?String(i.lastDone).slice(0,30):"",lastDoneBy:["a","b"].includes(i.lastDoneBy)?i.lastDoneBy:"",prio:i.prio==="high"?"high":""})),
    sortMode:l.sortMode==="manual"?"manual":"aisle",
    kind:["shopping","list","todo"].includes(l.kind)?l.kind:((typeof l.restockOnExit==="boolean"?l.restockOnExit:/spesa|supermercat/i.test(String(l.name||"")))?"shopping":"list"),
    doneLog:(Array.isArray(l.doneLog)?l.doneLog:[]).filter(x=>x&&x.id&&x.text&&/^\d{4}-\d{2}-\d{2}T/.test(String(x.at||""))).map(x=>({id:String(x.id).slice(0,120),itemId:String(x.itemId||"").slice(0,120),text:String(x.text).slice(0,120),at:String(x.at).slice(0,30),by:["a","b"].includes(x.by)?x.by:""})).sort((a,b)=>a.at.localeCompare(b.at)).slice(-LOG_MAX),
    template:(Array.isArray(l.template)?l.template:[]).map(t=>String(t||"").slice(0,120)).filter(Boolean).slice(0,200),
    // v1.19.0 — Acquisti nel tempo (con data e ora automatiche) e cestino della lista.
    purchases:(Array.isArray(l.purchases)?l.purchases:[]).filter(x=>x&&x.id&&x.text&&/^\d{4}-\d{2}-\d{2}T/.test(String(x.at||""))).map(x=>({id:String(x.id).slice(0,120),itemId:String(x.itemId||"").slice(0,120),text:String(x.text).slice(0,120),qty:Math.min(99,Math.max(1,Math.round(Number(x.qty)||1))),aisle:typeof x.aisle==="string"?x.aisle.slice(0,20):"",at:String(x.at).slice(0,30),by:["a","b"].includes(x.by)?x.by:"",...(Number(x.price)>0&&Number(x.price)<100000?{price:Math.round(Number(x.price)*100)/100}:{})})).sort((a,b)=>a.at.localeCompare(b.at)).slice(-LOG_MAX),
    trash:(Array.isArray(l.trash)?l.trash:[]).filter(x=>x&&x.id&&x.text&&/^\d{4}-\d{2}-\d{2}T/.test(String(x.deletedAt||""))).map(x=>({id:String(x.id).slice(0,120),text:String(x.text).slice(0,120),qty:Math.min(99,Math.max(1,Math.round(Number(x.qty)||1))),price:Number(x.price)>0?Math.round(Number(x.price)*100)/100:null,aisle:typeof x.aisle==="string"?x.aisle.slice(0,20):"",forWhom:["a","b"].includes(x.forWhom)?x.forWhom:"both",url:/^https:\/\//.test(String(x.url||""))?String(x.url).slice(0,500):"",image:/^https:\/\//.test(String(x.image||""))?String(x.image).slice(0,500):"",deletedAt:String(x.deletedAt).slice(0,30),by:["a","b"].includes(x.by)?x.by:""})).sort((a,b)=>b.deletedAt.localeCompare(a.deletedAt)).slice(0,200),
    history:Object.fromEntries(Object.entries(l.history&&typeof l.history==="object"?l.history:{}).filter(([k,v])=>k&&v&&v.text).slice(-300).map(([k,v])=>[k.slice(0,120),{text:String(v.text).slice(0,120),count:Math.max(1,Number(v.count)||1),last:String(v.last||"").slice(0,10),aisle:typeof v.aisle==="string"?v.aisle.slice(0,20):"",dates:(Array.isArray(v.dates)?v.dates:[]).map(d=>String(d||"").slice(0,10)).filter(d=>/^\d{4}-\d{2}-\d{2}$/.test(d)).slice(-12),qty:Math.min(99,Math.max(1,Math.round(Number(v.qty)||1)))}]))}));
  data.lists.forEach(l=>{ l.restockOnExit=l.kind==="shopping"; });
  // Preferiti: prodotti da rimettere in lista con un tocco (comuni a tutte le liste).
  // v1.51.0 — F10: riassunto mensile degli acquisti più vecchi (facoltativo)
  if(data.purchaseArchive!==undefined){ const pa=cleanArchive(data.purchaseArchive); if(Object.keys(pa).length) data.purchaseArchive=pa; else delete data.purchaseArchive; }
  if(data.dieta!==undefined){ const dt=cleanDieta(data.dieta); if(dt) data.dieta=dt; else delete data.dieta; } /* 1.54.0 — NF1 */
  data.favorites=(Array.isArray(data.favorites)?data.favorites:[]).filter(f=>f&&f.text).map(f=>({id:String(f.id||uid()).slice(0,120),text:String(f.text).slice(0,120),aisle:typeof f.aisle==="string"?f.aisle.slice(0,20):""})).slice(0,300);
  // Elementi eliminati (liste, articoli, gruppi, conti, categorie): servono a unire i backup senza farli ricomparire.
  const del=data.deleted&&typeof data.deleted==="object"?data.deleted:{};
  const cut=new Date(); cut.setDate(cut.getDate()-180); const cutISO=`${cut.getFullYear()}-${pad2(cut.getMonth()+1)}-${pad2(cut.getDate())}`;
  data.deleted=Object.fromEntries(Object.entries(del).filter(([k,v])=>k&&/^\d{4}-\d{2}-\d{2}$/.test(String(v))&&v>=cutISO).slice(-5000));
  // v1.50.0 — ripristini dopo un'eliminazione (vedi unmarkDeleted): stessa durata dei segni di eliminazione
  if(data.restored&&typeof data.restored==="object"){
    const rs=Object.fromEntries(Object.entries(data.restored).filter(([k,v])=>k&&/^-?\d{4}-\d{2}-\d{2}T[\d:.]+Z?$/.test(String(v))&&String(v).replace(/^-/,"").slice(0,10)>=cutISO).slice(-2000));
    if(Object.keys(rs).length) data.restored=rs; else delete data.restored;
  } else delete data.restored;

}
function defaultLists(groups){
  const casa=(groups.find(g=>/casa/i.test(g.name))||groups[0])?.id, coppia=(groups.find(g=>/coppia/i.test(g.name))||groups[0])?.id;
  return [
    {id:uid(),name:"Spesa",emoji:"🛒",groupId:coppia,items:[],kind:"shopping",restockOnExit:true,sortMode:"aisle",template:[],history:{}},
    {id:uid(),name:"Per la casa",emoji:"🏠",groupId:casa,items:[],kind:"list",restockOnExit:false,sortMode:"aisle",template:[],history:{}},
  ];
}
function defaultGroups(){
  return [
    {id:uid(),name:"Casa",emoji:"🏠",color:"#6B7FD7",defaultSplit:"half"},
    {id:uid(),name:"Spese di coppia",emoji:"💑",color:"#C25B9E",defaultSplit:"half"},
    {id:uid(),name:"Viaggi",emoji:"✈️",color:"#159C9C",defaultSplit:"half"},
  ];
}
function groupsById(){ return Object.fromEntries(state.groups.map(g=>[g.id,g])); }
function defaultPayerId(){
  const o=["a","b","joint"].includes(state.couple?.lastPayer)?state.couple.lastPayer:"a";
  return state.accounts.find(a=>a.owner===o)?.id || state.accounts[0]?.id || null;
}
function defaultGroupId(){
  const last=state.couple.lastGroupId;
  if(last && state.groups.some(g=>g.id===last)) return last;
  return (state.groups.find(g=>/coppia/i.test(g.name))||state.groups[0])?.id||null;
}
function groupOf(t){ return state.groups.some(g=>g.id===t.groupId) ? t.groupId : (state.groups.find(g=>/coppia/i.test(g.name))||state.groups[0])?.id; }
function groupLabel(gid){ const g=groupsById()[gid]; return g?`${g.emoji} ${g.name}`:"Gruppo"; }
/* v1.12.0 — Chi usa questo telefono (non viene sincronizzato): serve per "da Giulia" nelle liste e per gli avvisi. */
function myPerson(){ const v=localStorage.getItem("noidue_me"); return v==="a"||v==="b"?v:""; }
function askWhoAmI(){
  if(!window.SuiteSync||document.querySelector(".noidue-me-modal")) return;
  SuiteSync.modal(`<h3>Chi usa questo telefono?</h3><p class="suite-modal-text">Vedi e ricevi avvisi di cosa aggiunge l'altra persona.</p><div class="app-update-actions"><button type="button" class="noidue-me-btn" data-me="a" style="border-color:${safeColor(personColor("a"))}">${escapeHtml(personName("a"))}</button><button type="button" class="noidue-me-btn" data-me="b" style="border-color:${safeColor(personColor("b"))}">${escapeHtml(personName("b"))}</button></div>`,(wrap,close)=>{
    wrap.classList.add("noidue-me-modal");
    wrap.querySelectorAll("[data-me]").forEach(b=>b.addEventListener("click",()=>{ safeSetLocalStorage("noidue_me",b.dataset.me,{notify:false}); close(); renderAll(); if(typeof listDetailRefresh==="function") listDetailRefresh(); if(typeof renderPushCard==="function") renderPushCard(); showToast(`Ok: su questo telefono sei ${personName(b.dataset.me)}`); }));
  });
}
function personName(k){ return k==="a"||k==="b" ? state.couple[k].name : "Cassa comune"; }
function personColor(k){ return k==="a"||k==="b" ? state.couple[k].color : "#D4A83A"; }
function personInitial(k){ return (personName(k).trim()[0]||(k==="a"?"1":"2")).toUpperCase(); }
function otherPerson(k){ return k==="a"?"b":"a"; }
function accOwner(id){ return state.accounts.find(a=>a.id===id)?.owner || "joint"; }
function defaultSplitFor(type,gid=null){
  if(type==="income") return "personal";
  const g=gid?groupsById()[gid]:null;
  return g?.defaultSplit || state.couple.defaultSplit || "half";
}
function splitShareA(split,owner,type,gid=null){
  const mode=split?.mode || defaultSplitFor(type,gid);
  if(mode==="pct") return Math.min(100,Math.max(0,Number(split?.pctA ?? 50)))/100;
  if(mode==="other") return owner==="a"?0:1;
  if(mode==="personal") return owner==="a"?1:0;
  return 0.5;
}
function txDebt(t){
  if(!t || t.isBalanceAdjustment) return 0;
  const amount=Number(t.amount)||0;
  if(t.type==="transfer"){
    const from=accOwner(t.accountId), to=accOwner(t.toAccountId);
    if(from==="a"&&to==="b") return amount;
    if(from==="b"&&to==="a") return -amount;
    return 0;
  }
  const owner=accOwner(t.accountId);
  if(owner!=="a"&&owner!=="b") return 0;
  const shareA=splitShareA(t.split,owner,t.type,t.groupId);
  const v=owner==="a" ? amount*(1-shareA) : -amount*shareA;
  return t.type==="income" ? -v : v;
}
function isCoupleSettle(t){ return t.type==="transfer" && txDebt(t)!==0; }
function coupleBalance(){
  const today=todayISO();
  return Math.round(state.transactions.filter(t=>t.date<=today).reduce((s,t)=>s+txDebt(t),0)*100)/100;
}
/* 1.56.0 — "chi deve a chi" in una riga, per l'avviso dopo un movimento */
function balanceLine(){
  return `⚖️ ${oweInfo(coupleBalance()).text}`;
}
/* 1.59.0 — chi deve cosa, detto dal punto di vista di chi usa il telefono ("Ilaria ti deve 24,51 €",
   "Devi 2,47 € a Ilaria"). Se il telefono non sa chi sei, usa i due nomi. v>0: la persona 2 deve alla 1. */
function oweInfo(v,{future=false}={}){
  const a=Math.abs(Number(v)||0), amt=balancesHidden?"••••":fmt(a);
  if(a<0.005) return {even:true,tone:"even",label:"Siete in pari",amt:"",text:"Siete in pari"};
  const me=myPerson(), debtor=v>0?"b":"a", creditor=otherPerson(debtor);
  const deve=future?"dovrà":"deve", devi=future?"Dovrai":"Devi";
  if(me===creditor) return {debtor,creditor,tone:"in",label:`${personName(debtor)} ti ${deve}`,amt,text:`${personName(debtor)} ti ${deve} ${amt}`};
  if(me===debtor) return {debtor,creditor,tone:"out",label:`${devi} a ${personName(creditor)}`,amt,text:`${devi} ${amt} a ${personName(creditor)}`};
  return {debtor,creditor,tone:"in",label:`${personName(debtor)} ${deve} a ${personName(creditor)}`,amt,text:`${personName(debtor)} ${deve} ${amt} a ${personName(creditor)}`};
}
/* "te" / "tu" quando la persona è chi usa il telefono */
function whoName(k,{obj=false}={}){ return k===myPerson()?(obj?"te":"tu"):personName(k); }
/* Effetto di un movimento sul saldo tra voi, per le righe: null se non lo cambia. */
function txEffect(t){
  const v=txDebt(t); if(Math.abs(v)<0.005) return null;
  const today=todayISO(), fut=t.date>today;
  if(t.type==="transfer"){
    const from=accOwner(t.accountId), to=accOwner(t.toAccountId), me=myPerson(), amt=balancesHidden?"••••":fmt(Number(t.amount)||0);
    if(from===me) return {tone:"settle",label:`Hai ridato a ${personName(to)}`,amt,text:`Hai ridato ${amt} a ${personName(to)}`};
    if(to===me) return {tone:"settle",label:`${personName(from)} ti ha ridato`,amt,text:`${personName(from)} ti ha ridato ${amt}`};
    return {tone:"settle",label:`${personName(from)} ha ridato a ${personName(to)}`,amt,text:`${personName(from)} ha ridato ${amt} a ${personName(to)}`};
  }
  return oweInfo(v,{future:fut});
}
/* Come è divisa una spesa, in parole: "a metà", "tutta di Ilaria", "60% Gaetano · 40% Ilaria" */
function splitWords(t){
  if(t.type==="transfer") return "rimborso";
  const owner=accOwner(t.accountId);
  if(owner!=="a"&&owner!=="b") return "dalla cassa comune";
  const mode=t.split?.mode || defaultSplitFor(t.type,t.groupId);
  if(mode==="half") return "a metà";
  if(mode==="pct"){const p=Math.round(Number(t.split?.pctA ?? 50));return `${p}% ${personName("a")} · ${100-p}% ${personName("b")}`;}
  if(mode==="other"){ const o=otherPerson(owner); return o===myPerson()?"tutta tua":`tutta di ${personName(o)}`; }
  return owner===myPerson()?"solo tua":`solo di ${personName(owner)}`;
}
/* Quota di un movimento in un gruppo. Un rimborso "di tutti i gruppi" porta in settleAlloc
   la parte assegnata a ciascun gruppo (la somma è uguale al rimborso). */
function txDebtIn(t,gid){
  if(t.settleAlloc) return Number(t.settleAlloc[gid])||0;
  return groupOf(t)===gid ? txDebt(t) : 0;
}
function rescaleAlloc(t){
  const target=txDebt(t), keys=Object.keys(t.settleAlloc||{});
  const sum=keys.reduce((s,k)=>s+(Number(t.settleAlloc[k])||0),0);
  if(!keys.length||Math.abs(sum)<0.005){ delete t.settleAlloc; return; }
  keys.forEach(k=>{ t.settleAlloc[k]=Math.round(t.settleAlloc[k]*target/sum*100)/100; });
  const diff=Math.round((target-keys.reduce((s,k)=>s+t.settleAlloc[k],0))*100)/100;
  if(diff){ const big=keys.reduce((m,k)=>Math.abs(t.settleAlloc[k])>Math.abs(t.settleAlloc[m])?k:m,keys[0]); t.settleAlloc[big]=Math.round((t.settleAlloc[big]+diff)*100)/100; }
}
function groupBalance(gid){
  const today=todayISO();
  return Math.round(state.transactions.filter(t=>t.date<=today).reduce((s,t)=>s+txDebtIn(t,gid),0)*100)/100;
}
function debtSentence(v,{future=false}={}){
  return oweInfo(v,{future}).text;
}
function splitLabel(t){
  if(t.type==="transfer"||t.isBalanceAdjustment) return "";
  const owner=accOwner(t.accountId);
  if(owner!=="a"&&owner!=="b") return "comune";
  const mode=t.split?.mode || defaultSplitFor(t.type,t.groupId);
  if(mode==="half") return "a metà";
  if(mode==="pct"){const p=Math.round(Number(t.split?.pctA ?? 50));return `${p}/${100-p}`;}
  if(mode==="other") return `tutta di ${personName(otherPerson(owner))}`;
  return `solo di ${personName(owner)}`;
}
function coupleMonthStats(y,m,gid=null){
  const prefix=y==null?"":`${y}-${pad2(m+1)}`; // y nullo = tutti i movimenti
  const tx=state.transactions.filter(t=>t.date.startsWith(prefix) && t.type==="expense" && !t.isBalanceAdjustment && (!gid || groupOf(t)===gid));
  const out={paid:{a:0,b:0,joint:0},quota:{a:0,b:0},shared:[]};
  tx.forEach(t=>{
    const owner=accOwner(t.accountId);
    out.paid[owner==="a"||owner==="b"?owner:"joint"]+=t.amount;
    if(owner==="a"||owner==="b"){
      const sA=splitShareA(t.split,owner,t.type,t.groupId);
      out.quota.a+=t.amount*sA; out.quota.b+=t.amount*(1-sA);
      if(Math.abs(txDebt(t))>=0.005) out.shared.push(t);
    }
  });
  return out;
}
/* Campi "Gruppo" e "Come dividere" riutilizzati da movimento, ricorrente, pianificato e trasferimento.
   1.59.0 — Con setAccount (movimento e ricorrente) chi ha pagato e come si divide diventano UNA domanda sola,
   "Chi ha pagato e per chi?", con le scelte scritte per intero e la frase su chi deve cosa subito sotto.
   I dati restano quelli di prima: il conto di chi paga (accountId) + split {mode, pctA}. */
function mountSplitPicker(node, afterRow, {account, toAccount=()=>null, type, amount, initial, initialGroup=null, setAccount=null, accRow=null, onAccount=null}){
  const unified=typeof setAccount==="function";
  const row=document.createElement("div");
  row.className="field-row split-field"+(unified?" nd-who-field":"");
  row.innerHTML=`<label class="grp-lbl">Gruppo <button type="button" class="nd-info" data-nd-info="gruppo" aria-label="A cosa serve il gruppo">i</button></label><div class="chip-row group-chips"></div>
    <label class="split-lbl">${unified?"Chi ha pagato e per chi?":"Come dividere"} <button type="button" class="nd-info" data-nd-info="dividi" aria-label="Come funziona la divisione">i</button></label><div class="chip-row split-chips"></div>
    <div class="split-custom" hidden>${unified?`<div class="ndp-payer"></div>`:""}<div class="ndp-range"><span class="sc-a"></span><input type="range" min="0" max="100" step="5" aria-label="Percentuale a carico della persona 1"><span class="sc-b"></span></div></div>
    <p class="field-hint split-hint"></p>`;
  afterRow.after(row);
  if(unified) row.append(row.querySelector(".grp-lbl"),row.querySelector(".group-chips")); // prima chi paga, poi il gruppo
  let mode=initial?.mode || null;
  let groupId=state.groups.some(g=>g.id===initialGroup)?initialGroup:defaultGroupId();
  const chips=row.querySelector(".split-chips"), custom=row.querySelector(".split-custom"), range=custom.querySelector("input"), hint=row.querySelector(".split-hint"), label=row.querySelector(".split-lbl");
  const gChips=row.querySelector(".group-chips"), gLabel=row.querySelector(".grp-lbl");
  range.value=String(Number.isFinite(Number(initial?.pctA))?Number(initial.pctA):50);
  function get(){ return {mode:mode||defaultSplitFor(type(),groupId), pctA:Number(range.value)}; }
  function renderGroups(show){
    gChips.hidden=!show; gLabel.hidden=!show;
    if(!show) return;
    gChips.innerHTML=state.groups.map(g=>`<button type="button" class="chip${g.id===groupId?" active":""}" data-group="${escapeHtml(g.id)}"><span class="em">${escapeHtml(g.emoji)}</span>${escapeHtml(g.name)}</button>`).join("");
    gChips.querySelectorAll("[data-group]").forEach(b=>b.addEventListener("click",e=>{e.stopPropagation();groupId=b.dataset.group;refresh();}));
  }
  const accFor=k=>state.accounts.find(x=>x.owner===k)?.id||null;
  function paintHint(t){
    const amt=amount();
    const v=txDebt({type:t,amount:amt||0,accountId:account(),split:get(),groupId});
    hint.classList.remove("nd-tone-in","nd-tone-out","nd-tone-even","ndp-hint");
    if(!unified){
      hint.textContent=amt>0 ? (Math.abs(v)<0.005 ? (t==="income"?"Entrata personale: non cambia il saldo tra voi.":"Spesa personale: non cambia il saldo tra voi.") : debtSentence(v,{future:true})+".") : "";
      return;
    }
    hint.classList.add("ndp-hint");
    const owner=accOwner(account());
    if(owner!=="a"&&owner!=="b"){ hint.classList.add("nd-tone-even"); hint.textContent="➜ Dalla cassa comune: non cambia il saldo tra voi."; return; }
    if(!(amt>0)){ hint.classList.add("nd-tone-even"); hint.textContent="➜ Scrivi l'importo per vedere chi deve cosa."; return; }
    if(Math.abs(v)<0.005){ hint.classList.add("nd-tone-even"); hint.textContent="➜ Non cambia il saldo tra voi."; return; }
    const o=oweInfo(v,{future:true}); hint.classList.add("nd-tone-"+o.tone); hint.textContent=`➜ ${o.text}`;
  }
  function refreshUnified(t){
    const me=myPerson(), first=me||"a", second=otherPerson(first), owner=accOwner(account());
    const inc=t==="income", nm=k=>personName(k);
    if(accRow) accRow.hidden=true;
    label.hidden=false; chips.hidden=false;
    const cur=(owner==="a"||owner==="b")?(mode||defaultSplitFor(t,groupId)):null;
    const head=k=>k===me?(inc?"L'ho ricevuta io":"Ho pagato io"):(inc?`L'ha ricevuta ${nm(k)}`:`Ha pagato ${nm(k)}`);
    const optLabel=(k,m)=>{ const o=otherPerson(k);
      if(m==="half") return inc?"Di tutti e due":"A metà";
      if(m==="other") return o===me?"Tutta mia":`Tutta di ${nm(o)}`;
      return k===me?"Solo mia":me?"Solo sua":`Solo di ${nm(k)}`; };
    const sub=(k,m)=>{ const o=otherPerson(k);
      if(m==="half") return inc?"metà a testa":"ognuno la sua metà";
      if(m==="other") return o===me?"la paghi tu":`${nm(o)} la ripaga tutta`;
      return "non si divide"; };
    const col=k=>`<div class="ndp-col" style="--pc:${safeColor(personColor(k))}"><p class="ndp-head"><i></i>${escapeHtml(head(k))}</p>
      ${["half","other","personal"].map(m=>`<button type="button" class="ndp-opt${owner===k&&cur===m?" active":""}" data-pay="${k}" data-split="${m}"><b>${escapeHtml(optLabel(k,m))}</b><small>${escapeHtml(sub(k,m))}</small></button>`).join("")}</div>`;
    const hasJoint=!!accFor("joint");
    chips.className="chip-row split-chips ndp-grid";
    chips.innerHTML=col(first)+col(second)
      +(hasJoint?`<button type="button" class="ndp-opt ndp-wide${owner!=="a"&&owner!=="b"?" active":""}" data-pay="joint"><b>💰 Cassa comune</b><small>pagata con i soldi di tutti e due</small></button>`:"")
      +`<button type="button" class="ndp-opt ndp-wide ndp-pct${cur==="pct"?" active":""}" data-pay="${owner==="a"||owner==="b"?owner:first}" data-split="pct"><b>Altra divisione (%)</b><small>${cur==="pct"?`${nm("a")} ${range.value}% · ${nm("b")} ${100-Number(range.value)}%`:"es. 60% e 40%"}</small></button>`;
    chips.querySelectorAll("[data-pay]").forEach(b=>b.addEventListener("click",e=>{ e.stopPropagation();
      const id=accFor(b.dataset.pay); if(id){ setAccount(id); onAccount&&onAccount(); }
      if(b.dataset.split) mode=b.dataset.split; refresh(); }));
    custom.hidden=cur!=="pct";
    if(cur==="pct"){
      const pay=custom.querySelector(".ndp-payer");
      pay.innerHTML=`<span>${inc?"L'ha ricevuta":"Ha pagato"}</span>`+[first,second].map(k=>`<button type="button" class="chip${owner===k?" active":""}" data-pp="${k}">${escapeHtml(k===me?"Io":nm(k))}</button>`).join("");
      pay.querySelectorAll("[data-pp]").forEach(b=>b.addEventListener("click",e=>{ e.stopPropagation(); const id=accFor(b.dataset.pp); if(id){ setAccount(id); onAccount&&onAccount(); } refresh(); }));
      custom.querySelector(".sc-a").textContent=`${nm("a")} ${range.value}%`;
      custom.querySelector(".sc-b").textContent=`${100-Number(range.value)}% ${nm("b")}`;
    }
    paintHint(t);
  }
  function refresh(){
    const t=type(), owner=accOwner(account());
    row.hidden=false; label.hidden=false; chips.hidden=false;
    if(t==="transfer"){
      if(accRow) accRow.hidden=false;
      const to=toAccount()?accOwner(toAccount()):null;
      chips.hidden=true; custom.hidden=true; label.hidden=true;
      const settle=to && (owner==="a"||owner==="b") && (to==="a"||to==="b") && owner!==to;
      renderGroups(!!settle);
      hint.classList.remove("ndp-hint","nd-tone-in","nd-tone-out","nd-tone-even");
      hint.textContent=settle?`🤝 Conta come rimborso nel gruppo scelto: ${personName(owner)} dà a ${personName(to)}.`:"";
      row.hidden=!settle; return;
    }
    renderGroups(true);
    if(unified) return refreshUnified(t);
    if(owner!=="a"&&owner!=="b"){
      chips.hidden=true; custom.hidden=true; label.hidden=true;
      hint.textContent="Dalla cassa comune: non cambia il saldo tra voi."; return;
    }
    const cur=mode||defaultSplitFor(t,groupId), other=otherPerson(owner);
    const opts=[["half","A metà"],["pct","Percentuale"],["other",`Tutto a ${personName(other)}`],["personal",`Solo ${personName(owner)}`]];
    chips.innerHTML=opts.map(([k,l])=>`<button type="button" class="chip${cur===k?" active":""}" data-split="${k}">${escapeHtml(l)}</button>`).join("");
    chips.querySelectorAll("[data-split]").forEach(b=>b.addEventListener("click",e=>{e.stopPropagation();mode=b.dataset.split;refresh();}));
    custom.hidden=cur!=="pct";
    custom.querySelector(".sc-a").textContent=`${personName("a")} ${range.value}%`;
    custom.querySelector(".sc-b").textContent=`${100-Number(range.value)}% ${personName("b")}`;
    paintHint(t);
  }
  range.addEventListener("input",refresh);
  node.addEventListener("click",()=>setTimeout(refresh,0));
  node.addEventListener("input",e=>{ if(e.target!==range) refresh(); });
  refresh();
  return {get,refresh,getGroup:()=>{ state.couple.lastGroupId=groupId; return groupId; }};
}

let txType = "expense";
let selectedCategoryId = null;
let selectedAccountId = null;
let statsGroupMode = "category", statsNature="expense";

/* ---------------- Helpers on state ---------------- */
function accountsById(){ return Object.fromEntries(state.accounts.map(a=>[a.id,a])); }
/* v1.42.0 — Il nome del "conto" è sempre quello della persona (o "Cassa comune"): resta giusto anche se i nomi della coppia cambiano. */
function accLabel(acc){ return acc && ["a","b","joint"].includes(acc.owner) ? personName(acc.owner) : (acc?.name||""); }
function categoriesById(){ return Object.fromEntries(state.categories.map(c=>[c.id,c])); }
function macroCategoriesById(){ return Object.fromEntries(state.macroCategories.map(m=>[m.id,m])); }

/* v1.31.0 — Pulsante di scelta: mostra la scelta attuale e apre un menu piccolo (SuitePop). */
function pickButton({label,emoji="",value="",empty="Scegli",onOpen}){
  const b=document.createElement("button");
  b.type="button"; b.className="pick-btn";
  b.innerHTML=`<span class="pb-em" aria-hidden="true">${escapeHtml(emoji||"")}</span><span class="pb-tx"><small>${escapeHtml(label)}</small><b class="${value?"":"pb-empty"}">${escapeHtml(value||empty)}</b></span><span class="pb-chev" aria-hidden="true">▾</span>`;
  if(!emoji) b.querySelector(".pb-em").remove();
  b.setAttribute("aria-label",`${label}: ${value||empty}`);
  b.addEventListener("click",()=>onOpen&&onOpen(b));
  return b;
}
function openPick(anchor,title,items,onPick){ if(window.SuitePop) return SuitePop.open(anchor,{title,items,onPick}); }
/* v1.31.0 — Categoria con pulsanti (Macrocategoria · Categoria): ognuno apre un menu piccolo,
   al posto delle righe di chip sparse nel pannello. */
/* v1.48.0 — Categoria suggerita dal nome: prima quella usata l'ultima volta con lo stesso nome,
   poi parole chiave. Prima la spesa finiva nella prima categoria della lista (Affitto / mutuo). */
const CAT_HINTS=[
  [/\b(aere|volo|voli|hotel|albergo|b&b|airbnb|booking|valigi|vacanz|viagg|ryanair|easyjet|wizz)/,/viagg/],
  [/\b(treno|trenitalia|italo|bus|metro|taxi|uber|benzin|carbur|autostrad|parchegg|pedaggi|bollo)/,/trasport/],
  [/\b(pizz|ristor|trattor|osteria|sushi|cena|pranzo|aperitiv|kebab|burger|mcdonald|deliveroo|glovo|just ?eat|gelat)/,/ristor/],
  [/\b(supermerc|spesa|esselunga|coop|conad|carrefour|lidl|eurospin|aldi|penny|despar|pam|bennet|iper)/,/^spesa/],
  [/\b(farmac|medic|ticket|visita|dentist|parafarm)/,/farmac/],
  [/\b(luce|gas|bollett|internet|wifi|fibra|telefon|enel|a2a|iren|hera|tim|vodafone|iliad|fastweb)/,/bollett/],
  [/\b(affitto|mutuo|condomin)/,/affitto|mutuo/],
  [/\b(ikea|kasanova|action|leroy|brico|mobil|arred|mocio|detersiv|tigot|shein|casa|pulizi|tende|lenzuol)/,/^casa/],
  [/\b(regal|compleann|anniversar)/,/regal/],
  [/\b(cinema|teatro|concert|netflix|spotify|disney|prime video|museo|biglietto|svago|gate|discotec)/,/svago/],
  [/\b(zara|h&m|vestit|scarpe|giubbott|maglion|mascara|trucco|profum|shopping|amazon)/,/shopping|abbigl/],
];
function guessCategoryFor(name,kind="expense"){
  const k=normName(name); if(!k||k.length<3) return null;
  const cats=state.categories.filter(c=>c.kind===kind);
  const past=state.transactions.filter(t=>t.type===kind&&t.categoryId&&normName(t.name)===k).sort((a,b)=>b.date.localeCompare(a.date))[0];
  if(past&&cats.some(c=>c.id===past.categoryId)) return past.categoryId;
  if(kind!=="expense") return null;
  const low=" "+String(name).toLowerCase();
  for(const [re,target] of CAT_HINTS){ if(re.test(low)){ const c=cats.find(x=>target.test(x.name.toLowerCase())); if(c) return c.id; } }
  return null;
}
function renderCategoryPicker(container, kind, getSelected, onSelect){
  const macros = macroCategoriesById();
  const cats = state.categories.filter(c=>c.kind===kind);
  const groups = new Map();
  cats.forEach(c=>{
    const key = c.macroCategoryId && macros[c.macroCategoryId] ? c.macroCategoryId : "none";
    if(!groups.has(key)) groups.set(key, []);
    groups.get(key).push(c);
  });
  const macroOrder = state.macroCategories.filter(m=>groups.has(m.id)).map(m=>m.id);
  if(groups.has("none")) macroOrder.push("none");
  const selCat = cats.find(c=>c.id===getSelected());
  let activeMacro = container._activeMacro;
  if(selCat) activeMacro = selCat.macroCategoryId && macros[selCat.macroCategoryId] ? selCat.macroCategoryId : "none";
  if(!activeMacro || (activeMacro!=="all" && !groups.has(activeMacro))) activeMacro = "all";
  container._activeMacro = activeMacro;
  const currentList = activeMacro==="all" ? cats : (groups.get(activeMacro) || []);
  const rerender=()=>renderCategoryPicker(container, kind, getSelected, onSelect);
  const macroInfo=key=>key==="all"?{emoji:"🗂️",name:"Tutte"}:key==="none"?{emoji:"🏷️",name:"Altre"}:{emoji:macros[key].emoji,name:macros[key].name};
  container.innerHTML = "";
  container.classList.add("cat-pick");
  const title=document.createElement("p"); title.className="chip-group-title";
  title.innerHTML=`Categoria <button type="button" class="nd-info" data-nd-info="categoria" aria-label="A cosa serve la categoria">i</button>`;
  const row=document.createElement("div"); row.className="pick-row";
  const showMacro = macroOrder.length>1 || (macroOrder.length===1 && macroOrder[0]!=="none");
  if(showMacro){
    const mi=macroInfo(activeMacro);
    row.appendChild(pickButton({label:"Macrocategoria",emoji:mi.emoji,value:mi.name,onOpen:b=>openPick(b,"Macrocategoria",
      ["all",...macroOrder].map(k=>{ const x=macroInfo(k), n=k==="all"?cats.length:(groups.get(k)||[]).length; return {key:k,emoji:x.emoji,label:x.name,sub:`${n} ${n===1?"categoria":"categorie"}`,active:k===activeMacro}; }),
      k=>{ container._activeMacro=k; const list=k==="all"?cats:(groups.get(k)||[]);
        if(!list.find(c=>c.id===getSelected())) onSelect(list[0]?.id||null,{user:true});
        rerender(); const nb=container.querySelector(".pick-btn.pb-cat"); if(nb&&k!=="all"&&list.length>1) setTimeout(()=>nb.click(),60); })}));
  }
  const catBtn=pickButton({label:"Categoria",emoji:selCat?.emoji||"",value:selCat?.name||"",onOpen:b=>openPick(b,"Categoria",
    currentList.map(c=>({key:c.id,emoji:c.emoji,label:c.name,active:selCat&&selCat.id===c.id})),
    id=>{ onSelect(id,{user:true}); rerender(); })});
  catBtn.classList.add("pb-cat"); row.appendChild(catBtn);
  row.classList.add(row.children.length===1?"pick-1":"pick-2");
  container.append(title,row);
  if(!currentList.find(c=>c.id===getSelected()) && currentList[0]){ onSelect(currentList[0].id); rerender(); }
}
function monthTx(y=viewYear, m=viewMonth){
  const prefix = `${y}-${pad2(m+1)}`;
  return state.transactions.filter(t=>t.date.startsWith(prefix));
}
function accountBalance(accId){
  if(balanceCache.has(accId)) return balanceCache.get(accId);
  const start = state.accounts.find(a=>a.id===accId)?.balance || 0;
  const delta = state.transactions.reduce((sum,t)=>{
    if(t.type==="transfer") return sum + (t.accountId===accId ? -t.amount : t.toAccountId===accId ? t.amount : 0);
    if(t.accountId!==accId) return sum;
    return sum + (t.type==="income" ? t.amount : -t.amount);
  },0);
  const value=start+delta;
  balanceCache.set(accId,value);
  return value;
}
function totalBalance(){
  return state.accounts.reduce((sum,a)=> sum + accountBalance(a.id), 0);
}
function accountBalanceAtDate(accId, iso){
  // Saldo del conto al termine della giornata iso (incluso).
  const acc = state.accounts.find(a=>a.id===accId);
  if(!acc) return 0;
  const delta = state.transactions.reduce((sum,t)=>{
    if(t.date>iso) return sum;
    if(t.type==="transfer") return sum + (t.accountId===accId ? -t.amount : t.toAccountId===accId ? t.amount : 0);
    if(t.accountId!==accId) return sum;
    return sum + (t.type==="income" ? t.amount : -t.amount);
  },0);
  return acc.balance + delta;
}
function totalBalanceAtDate(iso){return state.accounts.reduce((sum,a)=>sum+accountBalanceAtDate(a.id,iso),0);}
function previousISO(iso){const d=new Date(iso+"T00:00:00");d.setDate(d.getDate()-1);return `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`;}

function recurringOccurrenceIndex(r,date){
  if(!r?.startDate || !date) return null;
  let d=r.startDate, index=1, safety=0;
  while(d<date && safety<2000){ d=stepDateISO(d,r.freq,r.startDate); index++; safety++; }
  return d===date ? index : null;
}
function recurringDateWithinLimits(r,date){
  if(!date) return false;
  if(r.endDate && date>r.endDate) return false;
  const max=Number(r.maxOccurrences)||0;
  if(max>0){
    const index=recurringOccurrenceIndex(r,date);
    if(!index || index>max) return false;
  }
  return true;
}
function recurringDurationLabel(r){
  const max=Number(r?.maxOccurrences)||0;
  if(max>0) return `${max} ${max===1?"rata":"rate"}`;
  if(r?.endDate) return `Fino al ${r.endDate.split("-").reverse().join("/")}`;
  return "Senza scadenza";
}

/* ---------------- Movimenti ricorrenti ---------------- */
/* v1.31.0 — Pagare prima della data: la prossima rata si registra oggi (earlyFor = la sua data)
   e la spesa fissa riparte dalla rata successiva. */
function recurringPrepaid(r,date){ return state.transactions.some(t=>t.recurringId===r.id && t.earlyFor===date); }
function recurringNextDue(r){
  if(!r || r.active===false) return null;
  let d=r.nextDate||r.startDate, safety=0;
  while(d && recurringPrepaid(r,d) && safety<60){ d=stepDateISO(d,r.freq,r.startDate); safety++; }
  if(!d || d<=todayISO() || !recurringDateWithinLimits(r,d)) return null;
  return d;
}
/* v1.31.2 — Annullare un pagamento anticipato: il movimento sparisce e la rata torna alla sua data. */
async function undoEarlyPayment(txId){
  const t=state.transactions.find(x=>x.id===txId); if(!t||!t.earlyFor) return;
  const r=t.recurringId?state.recurring.find(x=>x.id===t.recurringId):null;
  const dd=t.earlyFor.split("-").reverse().slice(0,2).join("/");
  if(!await askConfirm(`Annullare il pagamento di oggi? “${t.name||"Spesa"}” torna in programma per il ${dd}.`,{ok:"Annulla pagamento",danger:false})) return;
  const before={tx:JSON.parse(JSON.stringify(t)),next:r?r.nextDate:null};
  state.transactions=state.transactions.filter(x=>x.id!==txId); markDeleted(txId);
  if(r){ if(!r.nextDate || t.earlyFor<r.nextDate) r.nextDate=t.earlyFor; }
  generateRecurringTransactions();
  balanceCache.clear(); persist(); renderAll();
  showActionToast(`Pagamento annullato: di nuovo in programma il ${dd}`,"Annulla",()=>{
    if(r){ r.nextDate=before.next; state.transactions=state.transactions.filter(x=>!(x.recurringId===r.id&&x.date===before.tx.earlyFor)); }
    unmarkDeleted(before.tx.id);
    state.transactions.push(before.tx); balanceCache.clear(); persist(); renderAll();
  });
}
async function payRecurringNow(id){
  const r=state.recurring.find(x=>x.id===id); if(!r) return;
  const due=recurringNextDue(r);
  if(!due){ showToast("Nessuna rata futura da pagare"); return; }
  if(!await askConfirm(`Pagare oggi la rata del ${due.split("-").reverse().slice(0,2).join("/")} di “${r.name||"spesa fissa"}” (${fmt(r.amount)})? La spesa fissa resta attiva dalle rate successive.`,{ok:"Paga ora",danger:false})) return;
  const prevNext=r.nextDate;
  const tx={id:uid(),date:todayISO(),amount:r.amount,type:r.type,categoryId:r.categoryId,accountId:r.accountId,name:r.name||"",note:r.note||"",recurringId:r.id,split:r.split||null,groupId:r.groupId||null,earlyFor:due};
  state.transactions.push(tx);
  if((r.nextDate||"")<=due) r.nextDate=stepDateISO(due,r.freq,r.startDate);
  balanceCache.clear(); persist(); renderAll();
  showActionToast(`Rata del ${due.split("-").reverse().slice(0,2).join("/")} pagata oggi`,"Annulla",()=>{ state.transactions=state.transactions.filter(t=>t.id!==tx.id); markDeleted(tx.id); r.nextDate=prevNext; balanceCache.clear(); persist(); renderAll(); });
}
function generateRecurringTransactions(askConfirmation=false){
  const todayStr = todayISO();
  const due=state.recurring.filter(r=>{const next=r.nextDate||r.startDate;return r.active!==false && next && next<=todayStr && recurringDateWithinLimits(r,next);});
  if(askConfirmation && due.length && !confirm(`Oggi verranno registrati: ${due.slice(0,4).map(r=>r.name||"Ricorrente").join(", ")}${due.length>4?" e altri":""}. Confermi?`)) return;
  let changed = false;
  state.recurring.forEach(r=>{
    if(!r.nextDate) r.nextDate = r.startDate;
    let safety = 0;
    while(r.active!==false && r.nextDate <= todayStr && recurringDateWithinLimits(r,r.nextDate) && safety < 1000){
      if(!state.transactions.some(t=>t.recurringId===r.id && (t.date===r.nextDate || t.earlyFor===r.nextDate))){
        state.transactions.push({
          id: uid(), date: r.nextDate, amount: r.amount, type: r.type,
          categoryId: r.categoryId, accountId: r.accountId, name:r.name || "", note: r.note || "", recurringId: r.id, split: r.split || null, groupId: r.groupId || null,
        });
      }
      r.nextDate = stepDateISO(r.nextDate, r.freq, r.startDate);
      changed = true;
      safety++;
    }
  });
  if(changed) persist();
}
function refreshRecurringTransactions(recurringId){
  const rec = state.recurring.find(r=>r.id===recurringId);
  if(!rec) return;
  const today = todayISO();
  // Lo storico già contabilizzato è immutabile: una modifica alla ricorrenza
  // cambia solo l'occorrenza odierna (se ancora dovuta) e quelle future.
  state.transactions = state.transactions.filter(t=>t.recurringId!==recurringId || t.date<today || t.earlyFor);
  rec.nextDate = rec.startDate;
  let safety=0;
  while(rec.nextDate && rec.nextDate<today && safety<2000){
    rec.nextDate = stepDateISO(rec.nextDate, rec.freq, rec.startDate);
    safety++;
  }
  generateRecurringTransactions();
}
function removeRecurring(recurringId){
  const today=todayISO();
  state.recurring = state.recurring.filter(r=>r.id!==recurringId);
  state.planned = state.planned.filter(p=>p.recurringId!==recurringId);
  // Eliminare la regola non deve cancellare la contabilità storica già registrata.
  state.transactions = state.transactions.filter(t=>t.recurringId!==recurringId || t.date<today);
}

/* ---------------- Rendering: header ---------------- */
function renderHeader(){
  const daily=periodModes[activeView]==="day";
  {const lbl=document.getElementById("monthLabel");
  lbl.innerHTML=`<span class="pl-main">${periodLabel(activeView)}</span><span class="pl-sub">${periodSubLabel(activeView)} ▾</span>`;
  lbl.classList.toggle("is-day",periodModes[activeView]!=="month");}
  document.getElementById("monthLabel").setAttribute("aria-label",(daily?"Stai vedendo un solo giorno":"Stai vedendo tutto il mese")+". Tocca per cambiare");
  document.getElementById("periodDate").value=selectedDate();
  document.getElementById("periodReturn").hidden=true;
  // Noi Due: di base si vede tutto; la × toglie il filtro di mese/giorno.
  const filtered=periodModes[activeView]!=="all";
  document.getElementById("periodX").hidden=!filtered;
  document.getElementById("prevMonth").style.visibility=filtered?"":"hidden";
  document.getElementById("nextMonth").style.visibility=filtered?"":"hidden";
  document.getElementById("dayControl").hidden=!daily;
  // v1.17.0 — "Oggi": torna al mese corrente quando stai guardando un altro mese (come in Bilancio).
  {const today=new Date(), cur=viewYear===today.getFullYear()&&viewMonth===today.getMonth();
   const btn=document.getElementById("backToCurrentMonth");
   if(btn) btn.hidden=!(filtered&&!cur&&(activeView==="home"||activeView==="transactions"));}
  document.getElementById("prevMonth").setAttribute("aria-label",daily?"Giorno precedente":"Mese precedente");
  document.getElementById("nextMonth").setAttribute("aria-label",daily?"Giorno successivo":"Mese successivo");
  document.querySelectorAll("[data-period]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.period===periodModes[activeView])));
}

/* Icona occhio per mostra/nascondi importi (v1.3.21). */
function setEyeIcon(btn,hidden,showLabel,hideLabel){
  if(!btn) return;
  const open='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const closed='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.9 17.9A10.4 10.4 0 0 1 12 19C5.6 19 2 12 2 12a18.6 18.6 0 0 1 5.1-5.9"/><path d="M9.9 5.2A9.6 9.6 0 0 1 12 5c6.4 0 10 7 10 7a18.7 18.7 0 0 1-2.2 3.2"/><path d="M14.1 14.2a3 3 0 1 1-4.2-4.2"/><path d="M2 2l20 20"/></svg>';
  btn.innerHTML=hidden?closed:open;
  btn.setAttribute("aria-label",hidden?(showLabel||"Mostra importi"):(hideLabel||"Nascondi importi"));
  /* v1.24.0 — L'occhio fisso in alto a destra segue sempre lo stesso stato. */
  const fixed=document.getElementById("toggleBalanceFixed");
  if(fixed && btn!==fixed) setEyeIcon(fixed,hidden);
}

/* ---------------- Noi Due: card principale della Home (spese e chi ha pagato) ---------------- */
function renderNdHome(){
  const el=id=>document.getElementById(id);
  if(!el("ndMonthSpent")) return;
  const tx=periodTx("home").filter(t=>t.type==="expense"&&!t.isBalanceAdjustment);
  const paid={a:0,b:0,joint:0};
  tx.forEach(t=>{ const o=accOwner(t.accountId); paid[o==="a"||o==="b"?o:"joint"]+=t.amount; });
  const total=paid.a+paid.b+paid.joint, show=v=>balancesHidden?"••••":fmt(v);
  el("ndMonthSpent").textContent=show(total);
  el("ndMonthSpent").style.color="var(--ink)";
  ["a","b"].forEach(k=>{ const K=k.toUpperCase(); el("ndPaid"+K+"Label").textContent=personName(k); el("ndPaid"+K).textContent=show(paid[k]); el("ndDot"+K).style.background=personColor(k); });
  el("ndPaidJoint").textContent=show(paid.joint);
  // Rimborsi tra voi nel periodo (pastiglia nella carta).
  const settles=periodTx("home").filter(t=>isCoupleSettle(t)).reduce((s,t)=>s+t.amount,0);
  /* v1.51.0 — T4: tolti il vecchio "budget rimasto" di Bilancio (ndBudgetLeft, nascosto) e il codice dopo il return che non
     veniva mai eseguito. */
  try{ renderNdHomeHero(total,settles); }catch(e){ console.error("carta spese",e); } /* v1.47.0 */
}

/* v1.47.0 — CARTA DELLE SPESE COME IN BET TRACKER (riquadro in cima alla Home).
   Cifra grande delle spese del periodo scelto con i centesimi più piccoli; pastiglie: rispetto al mese prima (solo se guardi
   un mese: ▲ rosso = avete speso di più), ultimi 7 giorni, rimborsi tra voi; sotto le spese cumulate degli ultimi 30 giorni;
   tre caselle con chi ha pagato (voi due e la cassa comune); dentro la carta "chi deve a chi" che apre Saldi. */
function ndSpendSeries(days){
  const by=new Map(), today=todayISO(), out=[];
  state.transactions.forEach(t=>{ if(t.type==="expense"&&!t.isBalanceAdjustment) by.set(t.date,(by.get(t.date)||0)+(Number(t.amount)||0)); });
  let cum=0;
  for(let i=days-1;i>=0;i--){ const d=new Date(today+"T12:00:00"); d.setDate(d.getDate()-i); const iso=`${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`; cum+=by.get(iso)||0; out.push({date:iso,v:cum,day:by.get(iso)||0}); }
  return out;
}
function ndHeroSpark(vals){
  if(!vals || vals.length<2 || !(Math.max(...vals)>0)) return "";
  const W=300,H=56,lo=Math.min(...vals),hi=Math.max(...vals),rg=hi-lo||1;
  const xy=vals.map((v,i)=>[Math.round(i/(vals.length-1)*W*10)/10,Math.round((H-6-(v-lo)/rg*(H-14))*10)/10]);
  const line=xy.map((q,i)=>(i?"L":"M")+q[0]+" "+q[1]).join(" "), last=xy[xy.length-1];
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="nhSparkG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".32"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>`+
    `<path d="${line} L${W} ${H} L0 ${H} Z" fill="url(#nhSparkG)"/><path d="${line}" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${last[0]}" cy="${last[1]}" r="3.2" fill="#fff"/></svg>`;
}
function renderNdHomeHero(total,settles){
  const el=id=>document.getElementById(id); if(!el("ndMonthSpent")) return;
  const H=balancesHidden, money=v=>H?"••••":fmt(v);
  { const t=fmt(total), m=/^(.*?)([,.]\d{2})(\s*€.*)$/.exec(t);
    el("ndMonthSpent").innerHTML=H?'<span class="nh-int">••••</span>':m?`<span class="nh-int">${escapeHtml(m[1])}</span><span class="nh-dec">${escapeHtml(m[2]+m[3])}</span>`:`<span class="nh-int">${escapeHtml(t)}</span>`; }
  const ser=ndSpendSeries(30), pills=[];
  if((periodModes.home||"month")==="month"){
    /* mese in corso: si confronta con gli stessi giorni del mese prima (il 2 novembre con l'1-2 ottobre, non con tutto ottobre) */
    const pm=new Date(viewYear,viewMonth-1,1), pre=`${pm.getFullYear()}-${pad2(pm.getMonth()+1)}`, now=new Date();
    const cur=viewYear===now.getFullYear()&&viewMonth===now.getMonth(), upTo=cur?Math.min(now.getDate(),new Date(viewYear,viewMonth,0).getDate()):31;
    const prev=state.transactions.filter(t=>t.type==="expense"&&!t.isBalanceAdjustment&&String(t.date).startsWith(pre)&&Number(String(t.date).slice(8,10))<=upTo).reduce((s,t)=>s+(Number(t.amount)||0),0);
    if(prev>0.004){ const d=total-prev, c=d>0.004?"up":d<-0.004?"down":"zero";
      pills.push(`<span class="nh-pill ${c}"><i aria-hidden="true">${c==="up"?"▲":c==="down"?"▼":"●"}</i><b>${money(Math.abs(d))}</b><small>${cur?"stessi giorni di ":"rispetto a "}${MESI[pm.getMonth()].toLowerCase()}</small></span>`); }
  }
  const w7=ser.slice(-7).reduce((s,x)=>s+x.day,0);
  if(w7>0.004) pills.push(`<span class="nh-pill"><i aria-hidden="true">●</i><b>${money(w7)}</b><small>ultimi 7 giorni</small></span>`);
  if(settles>0.004) pills.push(`<span class="nh-pill set"><i aria-hidden="true">⇄</i><b>${money(settles)}</b><small>rimborsi tra voi</small></span>`);
  el("nhPills").innerHTML=pills.join("");
  el("nhSpark").innerHTML=ndHeroSpark(ser.map(x=>x.v));
}

/* ---------------- Rendering: Home ---------------- */
function renderHome(){
  setEyeIcon(document.getElementById("toggleBalanceFixed"),balancesHidden); // v1.51.0 — T4: l'occhio nascosto della carta non c'è più
  renderCoupleStrip();
  try{ renderHomeToday(); }catch(e){ console.warn("oggi",e); } /* 1.54.0 — NG1 */
  renderHomeLists();
  {const c=document.getElementById("seeAllTxCount"); if(c) c.textContent=periodTx("home").filter(t=>!t.isBalanceAdjustment).length;}
  document.querySelector("#view-home .hero-label").textContent=periodModes.home==="all"?"Spese totali":periodModes.home==="day"?"Spese del giorno":periodModes.home==="range"?"Spese del periodo":"Spese del mese";
  renderNdHome();
  const recent = periodTx("home").filter(t=>!t.isBalanceAdjustment).slice().sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id)).slice(0,5);
  renderTxRows(document.getElementById("recentTx"), recent);
  const hint=document.getElementById("txEmptyHint");
  hint.hidden = recent.length>0;
  hint.textContent=periodModes.home==="all"?"Nessun movimento. Tocca + per aggiungere una spesa.":periodModes.home==="day"?"Nessun movimento in questo giorno.":periodModes.home==="range"?"Nessun movimento nel periodo.":"Nessun movimento questo mese.";
}

/* v1.4.0 — Conferma in-app al posto del confirm() del browser. */
function askConfirm(message,{ok="Conferma",cancel="Annulla",danger=null}={}){
  return new Promise(resolve=>{
    const isDanger=danger??/elimin|azzera|sovrascriv|irreversib|non è reversibile/i.test(message);
    let d=document.getElementById("askDialog");
    if(!d){d=document.createElement("dialog");d.id="askDialog";d.className="ask-dialog";document.body.appendChild(d);}
    if(d.open) d.close();
    d.innerHTML=`<p class="ask-msg"></p><div class="ask-actions"><button type="button" class="ask-cancel"></button><button type="button" class="ask-ok"></button></div>`;
    d.querySelector(".ask-msg").textContent=message;
    const okBtn=d.querySelector(".ask-ok"),noBtn=d.querySelector(".ask-cancel");
    okBtn.textContent=isDanger&&ok==="Conferma"?"Elimina":ok; noBtn.textContent=cancel;
    okBtn.classList.toggle("danger",!!isDanger);
    let settled=false;
    const done=v=>{if(settled)return;settled=true;d.close();resolve(v);};
    okBtn.onclick=()=>done(true); noBtn.onclick=()=>done(false);
    d.oncancel=e=>{e.preventDefault();done(false);};
    d.onclick=e=>{if(e.target===d)done(false);};
    d.showModal(); noBtn.focus();
  });
}

/* v1.29.0 — Ogni riga che scorre di lato (anche quelle create dopo) resta ferma in verticale. */
function fermaScorrimentoVerticale(root){
  (root||document).querySelectorAll("body *").forEach(n=>{
    if(n.classList.contains("nd-hscroll")) return;
    const cs=getComputedStyle(n);
    // solo righe vere: flex in orizzontale e senza a-capo (i pannelli che scorrono in verticale restano come sono)
    if((cs.overflowX==="auto"||cs.overflowX==="scroll") && cs.overflowY!=="hidden" && /flex/.test(cs.display) && cs.flexDirection==="row" && cs.flexWrap==="nowrap" && n.scrollHeight<=n.clientHeight+8){
      n.classList.add("nd-hscroll");
    }
  });
}
{
  let t=null;
  const giro=()=>{ clearTimeout(t); t=setTimeout(()=>{ try{ fermaScorrimentoVerticale(); }catch(e){} },150); };
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",giro); else giro();
  try{ new MutationObserver(giro).observe(document.body||document.documentElement,{childList:true,subtree:true}); }catch(e){}
}
/* v1.50.0 — Avviso in basso: resta il tempo per leggerlo (da 2,5 a 6 secondi secondo la lunghezza), il VoiceOver lo legge
   (role=status) e gli errori restano finché non li chiudi con ✕. */
const TOAST_ERR_RE=/non riuscit|errore|esaurit|impossibile|non valido|insufficiente|non leggibil|non disponibil/i;
function appToastEl(){
  let toast=document.getElementById("appToast");
  if(!toast){toast=document.createElement("div");toast.id="appToast";document.body.appendChild(toast);}
  toast.setAttribute("role","status"); toast.setAttribute("aria-live","polite"); toast.setAttribute("aria-atomic","true");
  return toast;
}
function toastMs(text){ return Math.round(Math.min(6000,Math.max(2500,1200+String(text||"").length*55))); }
function showToast(message,{error=null}={}){
  const toast=appToastEl();
  const isErr=error??TOAST_ERR_RE.test(String(message||""));
  clearTimeout(toast._timer);
  toast.classList.toggle("toast-error",!!isErr);
  if(isErr){
    toast.innerHTML=`<span>${escapeHtml(message)}</span><button type="button" class="toast-x" aria-label="Chiudi l'avviso">✕</button>`;
    toast.querySelector(".toast-x").addEventListener("click",()=>{ toast.classList.remove("show"); toast.style.pointerEvents=""; });
    toast.style.pointerEvents="auto"; toast.classList.add("show"); return;
  }
  toast.style.pointerEvents=""; toast.textContent=message;toast.classList.add("show");toast._timer=setTimeout(()=>toast.classList.remove("show"),toastMs(message));
}
function showUndo(message, trashId){
  const toast=appToastEl(); toast.classList.remove("toast-error");

  toast.innerHTML=`<span>${escapeHtml(message)}</span><button type="button">Annulla</button>`;
  toast.classList.add("show");clearTimeout(toast._timer);
  toast.querySelector("button").addEventListener("click",()=>{restoreTrashItem(trashId);toast.classList.remove("show");});
  toast._timer=setTimeout(()=>toast.classList.remove("show"),5000);
}
function openMovementActionMenu({title="Movimento",onEdit,onDelete,onDuplicate,onRecurring,onPlanned,onPayNow,payLabel}){
  document.getElementById("movementActionOverlay")?.remove();
  const overlay=document.createElement("div");
  overlay.id="movementActionOverlay";
  overlay.className="movement-action-overlay";
  overlay.innerHTML=`
    <div class="movement-action-menu" role="dialog" aria-modal="true" aria-label="Azioni movimento">
      <div class="movement-action-handle" aria-hidden="true"></div>
      <p class="movement-action-title">${escapeHtml(title)}</p>
      <div class="movement-action-buttons"></div>
      <button type="button" class="movement-action-cancel">Annulla</button>
    </div>`;
  const actions=overlay.querySelector(".movement-action-buttons");
  const addAction=(label,cls,fn)=>{
    if(!fn) return;
    const icons={
      edit:`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4l11-11-4-4L4 16v4Zm12.5-16.5 4 4 1.2-1.2a1.4 1.4 0 0 0 0-2l-2-2a1.4 1.4 0 0 0-2 0L16.5 3.5Z"/></svg>`,
      duplicate:`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 8h11v11H8V8Zm-3 8H3V3h13v2H5v11Z"/></svg>`,
      recurring:`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 3l4 4-4 4V8H8a3 3 0 0 0-3 3v1H3v-1a5 5 0 0 1 5-5h9V3Zm-10 18l-4-4 4-4v3h9a3 3 0 0 0 3-3v-1h2v1a5 5 0 0 1-5 5H7v3Z"/></svg>`,
      planned:`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm0 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm1 3v5.2l3.6 2.1-1 1.7L11 13.3V7h2Z"/></svg>`,
      paynow:`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18v12H3V6Zm2 2v8h14V8H5Zm7 1.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM6 10h2v4H6v-4Zm10 0h2v4h-2v-4Z"/></svg>`,
      delete:`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 20a2 2 0 0 1-2-2V7h14v11a2 2 0 0 1-2 2H7Zm1-10v7h2v-7H8Zm6 0v7h2v-7h-2ZM4 6V4h5l1-1h4l1 1h5v2H4Z"/></svg>`
    };
    const btn=document.createElement("button");
    btn.type="button";btn.className=`movement-action-btn ${cls}`;
    btn.innerHTML=`<span class="movement-action-icon">${icons[cls]||""}</span><span>${label}</span>`;
    btn.addEventListener("click",()=>{overlay.remove();fn();});
    actions.appendChild(btn);
  };
  addAction(payLabel||"Paga ora","paynow",onPayNow);
  addAction("Modifica","edit",onEdit);
  addAction("Duplica","duplicate",onDuplicate);
  addAction("Rendi ricorrente","recurring",onRecurring);
  addAction("Pianifica di nuovo","planned",onPlanned);
  addAction("Elimina","delete",onDelete);
  overlay.querySelector(".movement-action-cancel").addEventListener("click",()=>overlay.remove());
  overlay.addEventListener("click",e=>{if(e.target===overlay) overlay.remove();});
  document.body.appendChild(overlay);
  bindOverlaySwipeDismiss(overlay);
  requestAnimationFrame(()=>overlay.classList.add("show"));
}
function enableLongPressActions(row,{title,onEdit,onDelete,onDuplicate,onRecurring,onPlanned,onPayNow,payLabel}){
  row.classList.add("longpress-actionable");
  let timer=null,startX=0,startY=0,longPressed=false;
  const cancel=()=>{if(timer){clearTimeout(timer);timer=null;}};
  row.addEventListener("touchstart",e=>{
    if(e.touches.length!==1) return;
    const t=e.touches[0];startX=t.clientX;startY=t.clientY;longPressed=false;
    cancel();
    timer=setTimeout(()=>{
      timer=null;longPressed=true;row._skipClick=true;
      if(navigator.vibrate) navigator.vibrate(18);
      openMovementActionMenu({title,onEdit,onDelete,onDuplicate,onRecurring,onPlanned,onPayNow,payLabel});
      setTimeout(()=>row._skipClick=false,450);
    },520);
  },{passive:true});
  row.addEventListener("touchmove",e=>{
    if(!timer || !e.touches.length) return;
    const t=e.touches[0];
    if(Math.hypot(t.clientX-startX,t.clientY-startY)>9) cancel();
  },{passive:true});
  row.addEventListener("touchend",()=>{cancel();if(longPressed){row._skipClick=true;setTimeout(()=>row._skipClick=false,250);}}, {passive:true});
  row.addEventListener("touchcancel",cancel,{passive:true});
  row.addEventListener("contextmenu",e=>{e.preventDefault();row._skipClick=true;openMovementActionMenu({title,onEdit,onDelete,onDuplicate,onRecurring,onPlanned,onPayNow,payLabel});setTimeout(()=>row._skipClick=false,250);});
}
function futureFromTx(t){
  const d=nextMonthSameDay(t.date);
  return {name:t.name||"",amount:t.amount,type:t.type,categoryId:t.categoryId,accountId:t.accountId,note:t.note||"",split:t.split||null,groupId:t.groupId||null,freq:"monthly",startDate:d,date:d,active:true};
}
function duplicateTransaction(t){
  if(!t || t.planned || t.isBalanceAdjustment) return null;
  const copy={...t,id:uid(),date:todayISO(),planned:false};
  delete copy.recurringId;
  delete copy.plannedId;
  state.transactions.push(copy);
  persist();
  renderAll();
  showToast("Movimento duplicato con la data di oggi");
  return copy;
}
/* v1.7.0 — Evidenzia nei risultati il testo cercato (nome, categoria, conto). */
let HL="";
function hlText(str){
  const e=escapeHtml(str);
  const q=String(HL||"").trim();
  if(!q) return e;
  const needle=escapeHtml(q).replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
  return e.replace(new RegExp(needle,"gi"),m=>`<mark class="hl">${m}</mark>`);
}
function withHighlight(q,fn){const prev=HL;HL=q||"";try{return fn();}finally{HL=prev;}}
/* v1.6.3 — Riga movimento unica per Home e R&P:
   riga 1: icona · nome · importo   —   riga 2: etichetta · categoria · conto · data (pastiglia). */
const KIND_ICONS={
  recurring:'<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M4 12a8 8 0 0113.6-5.7M20 12a8 8 0 01-13.6 5.7M17 3v4h-4M7 21v-4h4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  planned:'<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M4 10h16M9 3v4M15 3v4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  paid:'<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
};
function datePillHtml(iso,{relative=true,kind=null,paid=false}={}){
  if(!iso) return "";
  const d=new Date(iso+"T00:00:00");
  const days=Math.round((d-new Date(todayISO()+"T00:00:00"))/86400000);
  const rel=!relative?"":days===0?"oggi":days===1?"domani":days>1?`tra ${days} gg`:"";
  const label=kind==="recurring"?"Ricorrente":kind==="planned"?"Pianificata":"";
  const icon=paid?KIND_ICONS.paid:(kind?KIND_ICONS[kind]:"");
  const cls=`mv-date${kind?" kind-"+kind:""}${paid?" is-paid":""}${days===0?" is-today":days>0&&relative?" is-future":""}`;
  return `<span class="${cls}"${label?` title="${label}${paid?" · registrato":""}" aria-label="${label}${paid?" registrato":""}, ${d.getDate()} ${MESI[d.getMonth()]}"`:""}>${icon}${d.getDate()} ${MESI_BREVI[d.getMonth()].toLowerCase()}${rel?` · ${rel}`:""}</span>`;
}
/* v1.10.6 — Icona libera: si scrive con la tastiera emoji dell'iPhone, anche più di una.
   I suggerimenti sotto si aggiungono al campo; ✕ lo svuota. */
function emojiGraphemes(str){
  const t=String(str||"");
  try{ if(typeof Intl!=="undefined" && Intl.Segmenter) return [...new Intl.Segmenter("it",{granularity:"grapheme"}).segment(t)].map(x=>x.segment); }catch(e){}
  return Array.from(t);
}
function cleanEmoji(str,max=2){
  const isEmoji=g=>/\p{Extended_Pictographic}|\p{Regional_Indicator}|[\u20E3\uFE0F]/u.test(g);
  return emojiGraphemes(str).filter(g=>g.trim() && isEmoji(g)).slice(0,max).join("");
}
function buildEmojiField(row, initial, onChange){
  row.innerHTML="";row.classList.add("emoji-field");
  const wrap=document.createElement("div");wrap.className="emoji-input-wrap";
  const input=document.createElement("input");
  input.type="text";input.className="text-input emoji-input";input.value=cleanEmoji(initial)||"";
  input.setAttribute("aria-label","Icona: scrivi una o più emoji");input.placeholder="Tocca e usa la tastiera 😀";
  input.autocomplete="off";input.setAttribute("autocorrect","off");input.setAttribute("autocapitalize","off");input.spellcheck=false;
  const clear=document.createElement("button");clear.type="button";clear.className="emoji-clear";clear.textContent="✕";clear.setAttribute("aria-label","Svuota icona");
  wrap.append(input,clear);
  // Solo emoji dalla tastiera del telefono, niente icone suggerite.
  const hint=document.createElement("p");hint.className="field-hint emoji-hint";hint.textContent="Premi 😀 sulla tastiera (max 2).";
  const commit=()=>{const v=cleanEmoji(input.value);onChange(v||EMOJIS[0]);};
  input.addEventListener("input",()=>{const v=cleanEmoji(input.value);if(v!==input.value&&!input.value.endsWith("\u200D"))input.value=v;commit();});
  input.addEventListener("blur",()=>{input.value=cleanEmoji(input.value);commit();});
  clear.addEventListener("click",()=>{input.value="";input.focus();onChange(EMOJIS[0]);});
  row.append(wrap,hint);
  commit();
}
function emojiIconHtml(emoji){
  const grs=emojiGraphemes(emoji).slice(0,2);
  return (grs.length?grs:[emoji]).map(g=>`<span class="mv-ic-item">${escapeHtml(g)}</span>`).join("");
}
function movementRowHtml({emoji,color,title,badges="",meta="",amountHtml,type,date,relative=true,kind=null,paid=false}){
  const nEm=Math.max(1,Math.min(2,emojiGraphemes(emoji).length||1));
  return `<span class="mv-ic${nEm>1?` mv-ic-n${nEm}`:""}">${emojiIconHtml(emoji)}</span>
    <span class="mv-title"><span class="mv-name">${hlText(title)}</span></span>
    <span class="mv-amt ${type}">${amountHtml}</span>
    <span class="mv-meta"><span class="mv-meta-text">${meta}</span></span>
    ${datePillHtml(date,{relative:false,kind,paid})}`;
}
function nextMonthSameDay(iso){
  const d=new Date(iso+"T12:00:00"), day=d.getDate();
  const n=new Date(d.getFullYear(),d.getMonth()+1,1);
  n.setDate(Math.min(day,new Date(n.getFullYear(),n.getMonth()+1,0).getDate()));
  let out=`${n.getFullYear()}-${pad2(n.getMonth()+1)}-${pad2(n.getDate())}`;
  while(out<=todayISO()){const m=new Date(out+"T12:00:00");const k=new Date(m.getFullYear(),m.getMonth()+1,1);k.setDate(Math.min(day,new Date(k.getFullYear(),k.getMonth()+1,0).getDate()));out=`${k.getFullYear()}-${pad2(k.getMonth()+1)}-${pad2(k.getDate())}`;}
  return out;
}
function transferName(fromId,toId){
  const accs=accountsById();
  return `${accs[fromId]?.name||"Conto"} → ${accs[toId]?.name||"Conto"}`;
}
/* v1.48.0 — Movimenti divisi per mese, con il totale delle spese di ogni mese. */
/* v1.49.0 — Budget di coppia per categoria: speso nel mese (tutti e due) e quanto resta.
   La tacca sulla barra indica a che punto del mese siete. */
function renderHomeBudget(){
  const box=document.getElementById("homeBudget"); if(!box) return;
  const cats=state.categories.filter(c=>c.kind==="expense"&&Number(c.budget)>0);
  if(!cats.length){ box.hidden=true; box.innerHTML=""; return; }
  const now=new Date(), key=`${now.getFullYear()}-${pad2(now.getMonth()+1)}`, dim=new Date(now.getFullYear(),now.getMonth()+1,0).getDate(), pace=now.getDate()/dim;
  const spentBy={}; state.transactions.filter(t=>t.type==="expense"&&!t.isBalanceAdjustment&&String(t.date).startsWith(key)).forEach(t=>{ spentBy[t.categoryId]=(spentBy[t.categoryId]||0)+t.amount; });
  const tb=cats.reduce((s,c)=>s+Number(c.budget),0), ts=cats.reduce((s,c)=>s+(spentBy[c.id]||0),0);
  const show=v=>balancesHidden?"••••":fmt(v);
  box.hidden=false;
  /* v1.50.0 — Riquadro più leggibile: riga 1 titolo e Modifica, riga 2 il totale ("632 € di 550 €") con la sua barra e la
     tacca di oggi, sotto le categorie. Colore: ambra dall'85%, rosso solo oltre il 100%. */
  const bcls=r=>r>1?"over":r>=0.85?"warn":"ok", tr=tb>0?ts/tb:0;
  box.innerHTML=`<div class="hl-head"><span class="hl-title"><span class="hl-title-ic" aria-hidden="true">🎯</span>Budget di ${MESI[now.getMonth()].toLowerCase()}</span><button type="button" class="hl-all" data-bud-edit aria-label="Modifica i budget">Modifica ›</button></div>
    <div class="hb-total ${bcls(tr)}"><div class="hb-total-line"><b>${show(ts)}</b><span>di ${show(tb)}</span><em>${tr>1?`${show(ts-tb)} oltre`:`restano ${show(tb-ts)}`}</em></div>
      <span class="hb-bar" role="img" aria-label="Speso il ${Math.round(tr*100)}% del budget, siete al ${Math.round(pace*100)}% del mese"><i style="width:${Math.min(100,tr*100).toFixed(1)}%"></i><em style="left:${(pace*100).toFixed(1)}%"></em></span></div>
    <div class="hb-rows">${cats.map(c=>{ const s=spentBy[c.id]||0, b=Number(c.budget), r=s/b, cls=bcls(r);

      return `<div class="hb-row ${cls}"><span class="hb-em" aria-hidden="true">${emojiIconHtml(c.emoji)}</span><span class="hb-txt"><b>${escapeHtml(c.name)}</b><small>${r>1?`${show(s-b)} oltre il budget`:`restano ${show(b-s)}`}</small></span><span class="hb-amt">${show(s)}<small>di ${show(b)}</small></span><span class="hb-bar" aria-hidden="true"><i style="width:${Math.min(100,r*100).toFixed(1)}%"></i><em style="left:${(pace*100).toFixed(1)}%"></em></span></div>`; }).join("")}</div>`;
  box.querySelector("[data-bud-edit]").addEventListener("click",()=>openCategoriesHub("categories"));
}
/* v1.50.0 — F6: speso del mese per categoria e messaggio quando si passa una soglia del budget (85% e 100%). */
function categoryMonthSpent(catId,ym){ return state.transactions.filter(t=>t.type==="expense"&&!t.isBalanceAdjustment&&t.categoryId===catId&&String(t.date).startsWith(ym)).reduce((s,t)=>s+t.amount,0); }
function budgetCheckBefore(catId,date){ const ym=String(date||todayISO()).slice(0,7); return {catId,ym,spent:catId?categoryMonthSpent(catId,ym):0}; }
function budgetCrossMessage(catId,date,before){
  const c=state.categories.find(x=>x.id===catId), b=Number(c?.budget)||0; if(!c||b<=0) return "";
  const ym=String(date).slice(0,7); if(ym!==todayISO().slice(0,7)) return "";
  const prev=before&&before.catId===catId&&before.ym===ym?before.spent:categoryMonthSpent(catId,ym)-0, now=categoryMonthSpent(catId,ym);
  if(prev<=b&&now>b) return `🔴 ${c.name}: budget del mese superato di ${fmt(now-b)}`;
  if(prev<b*0.85&&now>=b*0.85) return `⚠️ ${c.name}: ${Math.round(now/b*100)}% del budget del mese`;
  return "";
}
function renderTxRowsByMonth(container,list){

  container.innerHTML="";
  const byM=new Map(); list.forEach(t=>{ const k=String(t.date).slice(0,7); if(!byM.has(k)) byM.set(k,[]); byM.get(k).push(t); });
  byM.forEach((arr,k)=>{
    const [y,m]=k.split("-").map(Number), tot=arr.filter(t=>t.type==="expense").reduce((s,t)=>s+t.amount,0);
    const h=document.createElement("p"); h.className="tx-month-head"; h.innerHTML=`<span>${MESI[m-1]||k} ${y}</span>${tot>0?`<b>${maskAmt(fmt(tot))}</b>`:""}`;
    const box=document.createElement("div"); renderTxRows(box,arr);
    container.append(h,...[...box.children]);
  });
}
function renderTxRows(container, list, {paidLabel=false}={}){
  const cats = categoriesById(), accs = accountsById(), macros = macroCategoriesById();
  container.innerHTML = "";
  list.forEach(t=>{
    const isTransfer=t.type==="transfer";
    const settle = isTransfer && isCoupleSettle(t);
    const cat = isTransfer ? (settle ? {name:"Rimborso",emoji:"🤝",color:personColor(accOwner(t.toAccountId)),macroCategoryId:null} : {name:t.atm?"Prelievo ATM":"Trasferimento",emoji:t.atm?"🏧":"↔",color:"#E8A33D",macroCategoryId:null}) : (t.isBalanceAdjustment ? {name:"Rettifica saldo",emoji:"⚖️",color:"#7BAE9D",macroCategoryId:null} : (cats[t.categoryId] || { name:"Categoria eliminata", emoji:"❔", color:"#999" }));
    const acc = accs[t.accountId] || { name:"Conto eliminato" };
    const destination=accs[t.toAccountId] || {name:"Conto eliminato"};
    const row = document.createElement("div");
    row.setAttribute("role","button"); row.tabIndex=0;
    row.className = "tx-row mv-row" + (t.planned ? " planned mv-kind-"+(t.recurringId?"recurring":"planned") : " mv-kind-past");
    row.dataset.id = t.id;
    const d = new Date(t.date+"T00:00:00");
    const originKind=t.recurringId?"recurring":(t.plannedId?"planned":null);
    const originLabel=originKind==="recurring"?"Ricorrente":originKind==="planned"?"Pianificata":"";
    const statusBadge = t.planned
      ? `<span class="status-badge ${t.recurringId?"recurring":"planned"}">${t.recurringId?"Ricorrente":"Pianificata"}</span>`
      : originKind
        ? `<span class="status-badge ${originKind}">${originLabel}</span>${paidLabel?`<span class="status-badge paid">Pagato</span>`:""}`
        : "";
    const title = settle ? `${personName(accOwner(t.accountId))} → ${personName(accOwner(t.toAccountId))}` : isTransfer ? `${accLabel(acc)} → ${accLabel(destination)}` : (t.name || t.note || cat.name);
    const sLabel = splitLabel(t) ? `${groupsById()[groupOf(t)]?.emoji||""} ${splitLabel(t)}`.trim() : "";
    let metaParts=isTransfer
      // v1.50.0 — "Rimborso tra voi" e il gruppo in due pezzi: vanno a capo come le altre righe invece di tagliare il gruppo
      ? (settle?`<span>Rimborso tra voi</span><span class="mv-sep" aria-hidden="true">·</span><span>${t.settleAlloc?"tutti i gruppi":escapeHtml(groupLabel(groupOf(t)))}</span>`:`<span>${t.atm?"Prelievo ATM":"Trasferimento"}</span>`)

      : `<span>${hlText(cat.name)}</span><span class="mv-sep" aria-hidden="true">·</span><span class="mv-acc mv-payer"><i class="mv-dot" style="background:${safeColor(personColor(acc.owner||"joint"))}" aria-hidden="true"></i>${hlText(accLabel(acc))}</span>${sLabel?`<span class="mv-sep" aria-hidden="true">·</span><span class="mv-split">${escapeHtml(sLabel)}</span>`:""}`;
    const eff = !t.isBalanceAdjustment ? txEffect(t) : null; // 1.59.0 — chi deve cosa, in ogni riga
    if(eff) metaParts += `<span class="mv-owe nd-tone-${eff.tone}">${escapeHtml(eff.text)}</span>`;
    const listBadge = (t.listId ? `<span class="mv-list-badge" title="Spesa registrata dalla lista ${escapeHtml(state.lists.find(x=>x.id===t.listId)?.name||"")}" aria-label="Dalla lista">🛒</span>` : "")
      + (t.receipt ? `<span class="mv-list-badge" aria-label="Con lo scontrino">🧾</span>` : ""); // v1.51.0 — F8
    row.innerHTML = movementRowHtml({emoji:cat.emoji,color:cat.color,title,badges:statusBadge,meta:listBadge+metaParts,
      amountHtml:`${isTransfer?"↔":t.type==="income"?"+":""}${fmt(t.amount)}`,type:t.type,date:t.date,relative:!!t.planned,
      kind:t.recurringId?"recurring":(t.plannedId?"planned":null),paid:!t.planned&&paidLabel});
    const openRow=()=>{
      if(row._skipClick) return;
      if(t.planned) openScheduledDetail(t.recurringId ? "recurring" : "planned", t.recurringId || t.plannedId, t.date);
      else openTxDetail(t.id);
    };
    row.addEventListener("click", openRow);
    activateRowFromKeyboard(row,openRow);
    const canDuplicate=!t.planned && !t.isBalanceAdjustment;
    enableLongPressActions(row,{
      title:title,
      onPayNow:(!t.planned&&t.earlyFor)?()=>undoEarlyPayment(t.id):null,
      payLabel:t.earlyFor?`Annulla pagamento (torna al ${t.earlyFor.split("-").reverse().slice(0,2).join("/")})`:"",
      onDuplicate:canDuplicate?()=>duplicateTransaction(t):null,
      // v1.10.7: un movimento registrato può diventare ricorrente o essere pianificato di nuovo.
      onRecurring:canDuplicate&&!isTransfer&&!t.recurringId?()=>openRecurringForm(null,futureFromTx(t)):null,
      onEdit:()=>{
        if(t.recurringId && state.recurring.some(r=>r.id===t.recurringId)) openRecurringForm(t.recurringId);
        else openAddTransaction(t.id);
      },
      onDelete:()=>{
        let deleted;
        if(t.planned){const p=state.planned.find(x=>x.id===t.plannedId);if(p){moveToTrash("planned",p);deleted=state.trash[0]?.id;}state.planned=state.planned.filter(p=>p.id!==t.plannedId);}
        else {moveToTrash("transaction",t);deleted=state.trash[0]?.id;state.transactions=state.transactions.filter(x=>x.id!==t.id);}
        persist();renderAll();if(deleted) showUndo("Elemento eliminato",deleted);
      }
    });
    container.appendChild(row);
  });
}

function escapeHtml(str){
  const d = document.createElement("div");
  d.textContent = String(str ?? "");
  return d.innerHTML;
}
function safeColor(value,fallback="#999999"){
  const v=String(value||"");
  return /^#[0-9a-f]{6}$/i.test(v) ? v : fallback;
}
function activateRowFromKeyboard(row,callback){
  row.addEventListener("keydown",e=>{
    if(e.target!==row || (e.key!=="Enter" && e.key!==" ")) return;
    e.preventDefault();callback();
  });
}

/* ---------------- Rendering: Transactions (full) ---------------- */
function renderTransactionsView(){
  document.getElementById("txMonthLabel").textContent = periodLabel("transactions");
  const pbtn=document.getElementById("txPeriodBtn"); if(pbtn) pbtn.innerHTML=`<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 10h16M9 3v4M15 3v4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>${periodLabel("transactions")}</span>`;
  const cats=categoriesById(), accounts=accountsById();
  const matches=t=>{
    if(txFilter!=="all"&&t.type!==txFilter) return false;
    if(txDateFrom&&t.date<txDateFrom) return false;if(txDateTo&&t.date>txDateTo) return false;
    const q=txSearchQuery.toLocaleLowerCase("it"); if(!q) return true;
    const hay=[t.name,t.note,cats[t.categoryId]?.name,accounts[t.accountId]?.name,accounts[t.toAccountId]?.name,t.type].filter(Boolean).join(" ").toLocaleLowerCase("it");
    return hay.includes(q);
  };
  const base=periodTx("transactions").filter(t=>!t.isBalanceAdjustment);
  const all = base.filter(matches).slice().sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id));
  const visibleAll=all.slice(0,txVisibleLimit);
  withHighlight(txSearchQuery,()=>renderTxRows(document.getElementById("allTx"), visibleAll));
  const loadMore=document.getElementById("loadMoreTxBtn");
  if(loadMore){loadMore.hidden=visibleAll.length>=all.length;loadMore.textContent=`Carica altri (${all.length-visibleAll.length})`;}
  document.getElementById("allTxEmptyHint").hidden = all.length>0;
  document.getElementById("allTxEmptyHint").textContent=periodModes.transactions==="all"?"Nessun movimento.":periodModes.transactions==="day"?"Nessun movimento in questo giorno.":periodModes.transactions==="range"?"Nessun movimento nel periodo.":"Nessun movimento questo mese.";

  const plannedWrap = document.getElementById("allTxPlannedWrap"); if(plannedWrap) plannedWrap.hidden=true;
}


/* ---------------- Rendering: Stats ---------------- */
let statsTrendRange = "1m", trendMode="flow";
function statsTransactions(){
  const end = new Date(viewYear,viewMonth+1,0);
  const start = new Date(end);
  if(statsTrendRange==="1w") start.setDate(end.getDate()-6);
  else if(statsTrendRange==="2w") start.setDate(end.getDate()-13);
  else if(statsTrendRange==="1m") start.setDate(1);
  else {
    const months={"2m":2,"3m":3,"6m":6,"1y":12}[statsTrendRange] || 1;
    start.setMonth(end.getMonth()-(months-1),1);
  }
  const from=`${start.getFullYear()}-${pad2(start.getMonth()+1)}-${pad2(start.getDate())}`;
  const to=`${end.getFullYear()}-${pad2(end.getMonth()+1)}-${pad2(end.getDate())}`;
  return state.transactions.filter(t=>!t.isBalanceAdjustment && t.date>=from && t.date<=to);
}
function renderTopCategoriesChart(entries,cats){
  if(!entries.length) return `<div class="top-categories-empty">Nessuna spesa nel periodo selezionato.</div>`;
  const max=Math.max(...entries.map(([,v])=>v),1);
  return `<div class="top-categories-chart" role="img" aria-label="Top 5 categorie di spesa">${entries.map(([id,value],index)=>{
    const cat=cats[id]||{};
    const pct=Math.max(4,(value/max)*100);
    const color=safeColor(cat.color,PALETTE[index%PALETTE.length]);
    return `<div class="top-category-row">
      <div class="top-category-meta"><span class="top-category-name"><span class="top-category-emoji">${escapeHtml(cat.emoji||"•")}</span>${escapeHtml(cat.name||"Altro")}</span><strong>${fmt(value)}</strong></div>
      <div class="top-category-track" aria-hidden="true"><span class="top-category-bar" style="width:${pct.toFixed(1)}%;background:${color}"></span></div>
    </div>`;
  }).join("")}</div>`;
}
function renderStats(){
  renderStatsBubblesNd();
  // v1.49.0 — un solo periodo: il mese scelto in alto vale anche per l'andamento e le cifre.
  const y0=viewYear, m0=viewMonth;
  if(typeof ndStM==="string"&&/^\d{4}-\d{2}$/.test(ndStM)){ viewYear=Number(ndStM.slice(0,4)); viewMonth=Number(ndStM.slice(5,7))-1; }
  statsTrendRange="1m";
  try{ renderStatsInner(); } finally{ viewYear=y0; viewMonth=m0; }
}
function renderStatsInner(){
  const tx=statsTransactions(), income=tx.filter(t=>t.type==="income").reduce((s,t)=>s+t.amount,0), expense=tx.filter(t=>t.type==="expense").reduce((s,t)=>s+t.amount,0);
  const now0=new Date(), days=(viewYear===now0.getFullYear()&&viewMonth===now0.getMonth())?now0.getDate():new Date(viewYear,viewMonth+1,0).getDate(); // media sui giorni passati
  const cats=categoriesById(), byCat={};tx.filter(t=>t.type==="expense").forEach(t=>{byCat[t.categoryId]=(byCat[t.categoryId]||0)+t.amount;});
  const topEntries=Object.entries(byCat).sort((a,b)=>b[1]-a[1]).slice(0,5);
  document.getElementById("statsInsights").innerHTML=`<div class="stat-card stat-row"><p class="stat-card-label">Media spese/giorno</p><p class="stat-card-value">${fmt(expense/days)}</p></div><div class="stat-card stat-row"><p class="stat-card-label">Spese del periodo</p><p class="stat-card-value">${fmt(expense)}</p></div>`; /* 1.54.0 — NG4: niente rosso, non sono errori */
  renderTrendSection(); // v1.51.0 — T4: tolte torta e "conti" di Bilancio (nascoste, ma ridisegnate a ogni giro)
}

/* v1.51.0 — T4: renderPie (torta di Bilancio, nascosta in Noi Due) è stata tolta. */
function buildBarsSVG(data){
  const w=360, h=190, left=42, right=8, top=16, bottom=30;
  const plotW=w-left-right, plotH=h-top-bottom, baseline=h-bottom;
  // v1.48.0 — asse con valori tondi (0 · 250 · 500 · 750) invece di 216,7 e 433,3.
  const rawMax=Math.max(1, ...data.map(d=>Math.max(d.income,d.expense)));
  const max=(()=>{ const x=rawMax/3, p=Math.pow(10,Math.floor(Math.log10(x))); const m=[1,2,2.5,5,10].find(k=>k*p>=x)||10; return m*p*3; })();
  const slot=plotW/Math.max(1,data.length), barW=slot*0.36;
  const labelStep=Math.max(1,Math.ceil(data.length/7));
  let chart="";
  for(let i=0;i<=3;i++){
    const y=baseline-plotH*i/3;
    const value=max*i/3;
    const label=new Intl.NumberFormat("it-IT", {notation:"compact",maximumFractionDigits:1}).format(value);
    chart+=`<line x1="${left}" y1="${y}" x2="${w-right}" y2="${y}" stroke="var(--line)" stroke-dasharray="3 5"/>
      <text x="${left-7}" y="${y+3}" text-anchor="end" font-size="10" fill="var(--ink-soft)">${maskAmt(label,"•••")}</text>`;
  }
  chart+=`<text x="${left-7}" y="10" text-anchor="end" font-size="10" fill="var(--ink-soft)">€</text>`;
  data.forEach((d,i)=>{
    const x=left+i*slot+slot*0.08;
    const incH=d.income>0?Math.max(1.5,d.income/max*plotH):0;
    const expH=d.expense>0?Math.max(1.5,d.expense/max*plotH):0;
    chart+=`<rect x="${x}" y="${baseline-incH}" width="${barW}" height="${incH}" rx="3" fill="var(--emerald)"><title>${d.label}: entrate ${maskAmt(fmt(d.income))}</title></rect>
      <rect x="${x+slot*0.44}" y="${baseline-expH}" width="${barW}" height="${expH}" rx="3" fill="var(--rust)"><title>${d.label}: uscite ${maskAmt(fmt(d.expense))}</title></rect>`;
    if(i%labelStep===0 || i===data.length-1){
      // Avoid crowding the last two labels in months with 31 days.
      if(i!==data.length-1 && data.length-1-i<labelStep*0.6) return;
      chart+=`<text x="${left+(i+0.5)*slot}" y="${h-10}" text-anchor="middle" font-size="10" fill="var(--ink-soft)">${d.label}</text>`;
    }
  });
  return `<svg class="chart money-bars" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Andamento delle entrate e delle uscite">${chart}</svg>`;
}

/* ---------------- Andamento (Statistiche) ---------------- */
function statsMonthTotals(y=viewYear,m=viewMonth){
  const prefix=`${y}-${pad2(m+1)}`;
  let income=0,expense=0;
  state.transactions.filter(t=>!t.isBalanceAdjustment && t.date.startsWith(prefix)).forEach(t=>{
    if(t.type==="income") income+=t.amount; else if(t.type==="expense") expense+=t.amount;
  });
  return {income,expense,net:income-expense};
}

function computeTrendData(range){
  if(range==="1m"){
    const y=viewYear, m=viewMonth;
    const daysInMonth = new Date(y, m+1, 0).getDate();
    const data = [];
    for(let d=1; d<=daysInMonth; d++){
      const iso = `${y}-${pad2(m+1)}-${pad2(d)}`;
      let income=0, expense=0;
      state.transactions.filter(t=>!t.isBalanceAdjustment && t.date===iso).forEach(t=>{ t.type==="income" ? income+=t.amount : expense+=t.amount; });
      data.push({ label:String(d), date:iso, income, expense });
    }
    return data;
  }
  if(range==="1w" || range==="2w"){
    const days = range==="1w" ? 7 : 14;
    const data = [];
    for(let i=days-1;i>=0;i--){
      const today = new Date();
      const inViewedMonth=today.getFullYear()===viewYear && today.getMonth()===viewMonth;
      const d = inViewedMonth ? new Date(viewYear,viewMonth,today.getDate()) : new Date(viewYear,viewMonth+1,0);
      d.setDate(d.getDate()-i);
      const iso = `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`;
      let income=0, expense=0;
      state.transactions.filter(t=>!t.isBalanceAdjustment && t.date===iso).forEach(t=>{ t.type==="income" ? income+=t.amount : expense+=t.amount; });
      data.push({ label: `${d.getDate()}/${d.getMonth()+1}`, date:iso, income, expense });
    }
    return data;
  }
  const monthsMap = { "2m":2, "3m":3, "6m":6, "1y":12 };
  const n = monthsMap[range] || 6;
  const months = [];
  for(let i=n-1;i>=0;i--){
    let m = viewMonth - i, y = viewYear;
    while(m<0){ m+=12; y-=1; }
    months.push({y,m});
  }
  return months.map(({y,m})=>({ ...statsMonthTotals(y,m), label: MESI_BREVI[m], date:`${y}-${pad2(m+1)}-${pad2(new Date(y,m+1,0).getDate())}` }));
}

function renderTrendSection(){
  const data = trendMode==="compare" ? computeTrendData("2m") : computeTrendData(statsTrendRange);
  if(trendMode==="balance"){
    let running=data.length?totalBalanceAtDate(previousISO(data[0].date)):totalBalance();
    const points=data.map(d=>{running+=d.income-d.expense;return {...d,balance:running};});
    const wrap=document.getElementById("barWrap");
    wrap.innerHTML=buildLineSVG(points,"var(--ink)");
    setupLineChart(wrap,points);
  }else if(trendMode==="flow"){ /* 1.54.0 — NG5: curva che si somma giorno per giorno, con il mese prima tratteggiato */
    const wrap=document.getElementById("barWrap"); wrap.innerHTML=ndCumSVG(); makeChartExpandable(wrap,"Spese del mese","Piena: questo mese · tratteggiata: il mese prima.");
  }else {
    const wrap=document.getElementById("barWrap");wrap.innerHTML = buildBarsSVG(data);
    makeChartExpandable(wrap,trendMode==="compare"?"Confronto mensile":"Entrate e uscite","Confronta entrate e uscite nel periodo selezionato.");
  }
  const totalIncome = data.reduce((s,d)=>s+d.income,0);
  const totalExpense = data.reduce((s,d)=>s+d.expense,0);
  const net = totalIncome - totalExpense;
  // v1.48.0 — Entrate e netto non servono in un'app di spese di coppia: restano le cifre sotto il grafico.
  document.getElementById("trendLegend").innerHTML = "";
}
document.querySelectorAll("#trendModeToggle [data-trend-mode]").forEach(btn=>btn.addEventListener("click",()=>{trendMode=btn.dataset.trendMode;document.querySelectorAll("#trendModeToggle .type-opt").forEach(x=>x.classList.toggle("active",x===btn));renderTrendSection();}));

/* ---------------- Rendering: More (macrocategorie, categorie, grafo, dati) ---------------- */
function moveCategory(id,delta){
  const index=state.categories.findIndex(c=>c.id===id); if(index<0) return;
  const groupKey=c=>(c.macroCategoryId||"none");
  const key=groupKey(state.categories[index]);
  const peerIndexes=state.categories.map((c,i)=>groupKey(c)===key?i:-1).filter(i=>i>=0);
  const pos=peerIndexes.indexOf(index), targetPos=pos+delta;
  if(targetPos<0 || targetPos>=peerIndexes.length) return;
  const targetIndex=peerIndexes[targetPos];
  [state.categories[index],state.categories[targetIndex]]=[state.categories[targetIndex],state.categories[index]];
  persist();renderAll();
}
function reorderControls(label,onUp,onDown,canUp,canDown){
  const controls=document.createElement("span");controls.className="reorder-actions";
  const up=document.createElement("button");up.type="button";up.className="reorder-btn";up.textContent="↑";up.setAttribute("aria-label",`Sposta ${label} su`);up.disabled=!canUp;up.addEventListener("click",e=>{e.stopPropagation();onUp();});
  const down=document.createElement("button");down.type="button";down.className="reorder-btn";down.textContent="↓";down.setAttribute("aria-label",`Sposta ${label} giù`);down.disabled=!canDown;down.addEventListener("click",e=>{e.stopPropagation();onDown();});
  controls.append(up,down);return controls;
}
function renderCategories(){
  const container = document.getElementById("categoriesList");
  if(!container) return;
  const macros = macroCategoriesById();
  container.innerHTML = "";

  function buildRow(c,position,total){
    const wrap=document.createElement("div");wrap.className="category-manage-row";
    const row = document.createElement("button");
    row.className = "category-row";
    row.innerHTML = `
      <span class="ic">${emojiIconHtml(c.emoji)}</span>
      <span class="info">
        <p class="nm">${escapeHtml(c.name)}</p>
        <p class="sub">${(n=>`${n} ${n===1?"movimento":"movimenti"}`)(state.transactions.filter(t=>t.categoryId===c.id).length)}${Number(c.budget)>0?` · 🎯 ${fmt(Number(c.budget))} al mese`:""}</p>
      </span>
      <span class="chev">›</span>`;
    row.addEventListener("click", ()=> openCategoryForm(c.id));
    wrap.appendChild(row);
    wrap.appendChild(reorderControls(`categoria ${c.name}`,()=>moveCategory(c.id,-1),()=>moveCategory(c.id,1),position>0,position<total-1));
    return wrap;
  }

  const groups = new Map();
  state.categories.forEach(c=>{
    const key = c.macroCategoryId && macros[c.macroCategoryId] ? c.macroCategoryId : "none";
    if(!groups.has(key)) groups.set(key, []);
    groups.get(key).push(c);
  });

  state.macroCategories.forEach(m=>{
    if(!groups.has(m.id)) return;
    const group = document.createElement("div");
    group.className = "category-group";
    group.innerHTML = `<p class="category-group-title"><span>${escapeHtml(m.emoji)}</span>${escapeHtml(m.name)}</p>`;
    const items=groups.get(m.id);items.forEach((c,i)=> group.appendChild(buildRow(c,i,items.length)));
    container.appendChild(group);
  });

  if(groups.has("none")){
    const group = document.createElement("div");
    group.className = "category-group";
    group.innerHTML = `<p class="category-group-title">Categorie di spesa</p>`;
    const items=groups.get("none");items.forEach((c,i)=> group.appendChild(buildRow(c,i,items.length)));
    container.appendChild(group);
  }
}

function renderCategoryGraph(){
  const container = document.getElementById("categoryGraph");
  if(!container) return;
  container.innerHTML = "";

  function buildMacroNode(title, emoji, color, children){
    const macroNode = document.createElement("div");
    macroNode.className = "graph-macro";
    macroNode.innerHTML = `<div class="graph-macro-node" style="border-color:${safeColor(color,"#999999")}"><span class="em">${escapeHtml(emoji)}</span>${escapeHtml(title)}</div>`;
    if(children.length){
      const branch = document.createElement("div");
      branch.className = "graph-branch";
      children.forEach(c=>{
        const node = document.createElement("div");
        node.className = "graph-cat-node";
        node.innerHTML = `<span class="em">${escapeHtml(c.emoji)}</span>${escapeHtml(c.name)}`;
        branch.appendChild(node);
      });
      macroNode.appendChild(branch);
    }
    return macroNode;
  }

  state.macroCategories.forEach(m=>{
    const children = state.categories.filter(c=>c.macroCategoryId===m.id);
    container.appendChild(buildMacroNode(m.name, m.emoji, m.color, children));
  });

  const orphan = state.categories.filter(c=> !c.macroCategoryId || !state.macroCategories.find(m=>m.id===c.macroCategoryId));
  if(orphan.length){
    container.appendChild(buildMacroNode("Senza macrocategoria", "❔", "var(--line)", orphan));
  }

  if(!state.macroCategories.length && !orphan.length){
    container.innerHTML = `<p class="empty-hint">Crea categorie e macrocategorie per vedere la struttura.</p>`;
  }
}

/* ---------------- Master render ---------------- */
function renderAll(){
  // v1.10.4: con il saldo nascosto si nascondono tutti gli importi dell'app (movimenti, budget, statistiche).
  document.documentElement.classList.toggle("amounts-hidden",!!balancesHidden);
  // Mantiene coerente lo stato anche se l'app resta aperta o torna in primo piano
  // dopo la data di scadenza: ciò che è dovuto entra subito nei Movimenti.
  generateRecurringTransactions(false);
  if(activeView==="home"&&(periodModes.home==="all"||periodModes.home==="month")) safeSetLocalStorage(HOME_PERIOD_KEY,periodModes.home,{notify:false});
  // v1.50.0 — scheda attiva per VoiceOver e per il CSS (l'occhio si vede solo dove ci sono cifre)
  document.documentElement.dataset.view=activeView;
  document.querySelectorAll(".tabbar .tab").forEach(t=>{ if(t.classList.contains("active")) t.setAttribute("aria-current","page"); else t.removeAttribute("aria-current"); });

  renderHeader();
  renderHome();

  renderHomeBudget();
  renderCouple();
  renderTransactionsView();
  renderStats();
  renderCategories();
  renderBackupStatus();
  if(activeView==="dieta") renderDieta(); // v1.52.0
}
function renderBackupStatus(){
  const backup=document.getElementById("backupStatus");
  if(!backup) return;
  const last=localStorage.getItem("noidue_last_backup");
  backup.classList.remove("warning");
  if(!last){
    backup.textContent="Nessun backup esportato.";
    backup.classList.add("warning");
    return;
  }
  const lastDate=new Date(last);
  const days=Math.floor((Date.now()-lastDate.getTime())/86400000);
  if(!Number.isFinite(days) || days>=BACKUP_WARNING_DAYS){
    backup.textContent=`Backup consigliato: l'ultimo risale a ${Number.isFinite(days)?days+" giorni fa":"una data non valida"}.`;
    backup.classList.add("warning");
  }else{
    backup.textContent=`Ultimo backup esportato: ${lastDate.toLocaleDateString("it-IT")}`;
  }
}

/* ---------------- Navigation ---------------- */
function updateMonthNavVisibility(){
  // Il mese si sceglie solo in Home e R&P; nelle altre schede la barra è nascosta.
  const hideMonth = !(activeView==="home" || activeView==="recurring"); // v1.5.1: barra del mese solo in Home e R&P
  ["prevMonth","monthLabel","nextMonth"].forEach(id=>{
    document.getElementById(id).style.display = hideMonth ? "none" : "";
  });
  document.querySelector(".topbar").style.display = hideMonth ? "none" : "";
  // v1.5.0: la barra del mese sta sotto il titolo della scheda, così il titolo non cambia posizione.
  const section=document.getElementById("view-"+activeView);
  const bar=document.querySelector(".topbar"),ret=document.getElementById("periodReturn");
  if(section && !hideMonth){
    const anchor=section.querySelector(":scope > .rp-title-row, :scope > .view-title");
    if(anchor){ if(anchor.nextElementSibling!==bar) anchor.after(bar,ret); }
    else if(section.firstElementChild!==bar) section.prepend(bar,ret);
  }
  // Il FAB "+" ha senso solo dove si vedono/aggiungono movimenti reali (Home, Movimenti).
  const showFab = activeView!=="more";
  document.getElementById("fabAdd").classList.toggle("is-hidden",!showFab);
}
function switchView(view,{animate=false,direction=0,nav=null,restore=null}={}){
  closeDatePicker();
  closePeriodMenu();
  // v1.9.0: cambiando sezione dalla barra in basso si abbandona la sotto-pagina.
  if(!nav && subNav && !isSubView(view)){
    subNav=null;
    if(history.state && history.state.mtSub){ignoreNextPop=true;try{history.back();}catch(e){ignoreNextPop=false;}}
  }
  const prevView = activeView;
  activeView = view;
  const PAIR=["home","recurring"];
  if(restore){
    viewYear=restore.year;viewMonth=restore.month;viewDay=restore.day;
    if(restore.mode) periodModes[view]=restore.mode;
    if(restore.range) periodRange={...restore.range};
  }else if(PAIR.includes(view) && (PAIR.includes(prevView) || (isSubView(prevView) && PAIR.includes(SUBVIEW_PARENT[prevView])))){
    // v1.10.3: Home e R&P mostrano sempre lo stesso mese/periodo.
    const other=PAIR.includes(prevView)?prevView:SUBVIEW_PARENT[prevView]==="home"?"home":"recurring";
    if(other!==view) periodModes[view]=periodModes[other]==="day"&&view==="recurring"?"month":periodModes[other];
  }else if(["home","recurring","stats"].includes(view)){
    const today=new Date();
    viewYear=today.getFullYear();viewMonth=today.getMonth();viewDay=today.getDate();
    periodModes[view]=view==="home"?homePeriodPref():"month";
    if(PAIR.includes(view)){periodModes.home=homePeriodPref();periodModes.recurring="month";}
  }
  document.querySelectorAll(".view").forEach(v=>{
    v.classList.remove("view-swipe-next","view-swipe-prev");
    v.classList.toggle("active", v.dataset.view===view);
  });
  document.querySelectorAll(".tab").forEach(t=> t.classList.toggle("active", t.dataset.view===((view==="planned"||view==="transactions")?"home":view==="rpall"?"recurring":view==="dieta"?"liste":view)));
  updateMonthNavVisibility();
  renderAll();
  const active=document.querySelector(`.view[data-view="${view}"]`);
  if(animate && active){
    void active.offsetWidth;
    active.classList.add(direction>0?"view-swipe-next":"view-swipe-prev");
    active.addEventListener("animationend",()=>active.classList.remove("view-swipe-next","view-swipe-prev"),{once:true});
  }
  if(nav && active){
    const cls=nav==="push"?"view-push":"view-pop";
    active.classList.remove("view-push","view-pop");
    void active.offsetWidth;
    active.classList.add(cls);
    active.addEventListener("animationend",()=>active.classList.remove(cls),{once:true});
  }
  window.scrollTo(0,restore?restore.scrollY||0:0);
  if(restore) requestAnimationFrame(()=>window.scrollTo(0,restore.scrollY||0));
}
/* ---------------- v1.9.0 — Sotto-pagine e ritorno indietro ----------------
   "Vedi tutti" apre una sotto-pagina; si torna alla sezione da cui è stata
   aperta con il pulsante ‹, con uno swipe verso destra o con il tasto
   Indietro di Android. Periodo e posizione di scorrimento vengono ripristinati. */
const SUBVIEW_PARENT={transactions:"home",dieta:"liste"}; /* v1.52.0 — Dieta e ricette */
var subNav=null, ignoreNextPop=false;
try{if("scrollRestoration" in history) history.scrollRestoration="manual";}catch(e){}
function isSubView(v){return Object.prototype.hasOwnProperty.call(SUBVIEW_PARENT,v);}
function openSubView(view){
  subNav={from:activeView,scrollY:window.scrollY,year:viewYear,month:viewMonth,day:viewDay,mode:periodModes[activeView],range:periodRange?{...periodRange}:null};
  switchView(view,{nav:"push"});
  try{history.pushState({mtSub:view},"");}catch(e){}
}
function performBack(){
  const n=subNav; subNav=null;
  if(n){
    switchView(n.from,{nav:"pop",restore:n});
    const y=n.scrollY||0;
    setTimeout(()=>{if(activeView===n.from && Math.abs(window.scrollY-y)>40) window.scrollTo(0,y);},320);
  }
  else if(isSubView(activeView)) switchView(SUBVIEW_PARENT[activeView],{nav:"pop"});
}
function goBack(){
  if(subNav && history.state && history.state.mtSub){try{history.back();return;}catch(e){}}
  performBack();
}
window.addEventListener("popstate",()=>{
  if(ignoreNextPop){ignoreNextPop=false;return;}
  // Con un pannello aperto, "Indietro" chiude prima il pannello.
  const sheets=[...overlayRoot.querySelectorAll(".sheet")];
  const top=sheets[sheets.length-1];
  if(top && typeof top._close==="function"){
    top._close();
    if(subNav && isSubView(activeView)){try{history.pushState({mtSub:activeView},"");}catch(e){}}
    return;
  }
  if(subNav || isSubView(activeView)) performBack();
});
document.querySelectorAll("[data-nav-back]").forEach(b=>b.addEventListener("click",goBack));
document.getElementById("openDietaBtn")?.addEventListener("click",()=>openSubView("dieta")); // v1.52.0
document.querySelectorAll(".tab").forEach(tab=>{
  tab.addEventListener("click", ()=> switchView(tab.dataset.view));
});

// Swipe orizzontale: attivo solo in Home. In R&P è disabilitato.
// Direzione: swipe verso destra = mese precedente; swipe verso sinistra = mese successivo.
const MONTH_SWIPE_VIEWS=["home"];
const viewsRoot=document.getElementById("views");
let monthSwipeStartX=0,monthSwipeStartY=0,monthSwipeBlocked=false;
function moveMonthFromSwipe(delta){
  txVisibleLimit=TX_PAGE_SIZE;
  const d=new Date(viewYear,viewMonth+delta,1);
  viewYear=d.getFullYear();
  viewMonth=d.getMonth();
  viewDay=Math.min(viewDay,new Date(viewYear,viewMonth+1,0).getDate());
  closePeriodMenu();
  renderAll();
}
viewsRoot.addEventListener("touchstart",e=>{
  if(e.touches.length!==1 || !MONTH_SWIPE_VIEWS.includes(activeView)){monthSwipeBlocked=true;return;}
  const target=e.target;
  monthSwipeBlocked=Boolean(target.closest("input,textarea,select,button,a,[contenteditable='true'],.chart-wrap,.sheet,.movement-action-overlay"))
    || insideHScroller(target,viewsRoot);
  if(monthSwipeBlocked) return;
  const t=e.touches[0];monthSwipeStartX=t.clientX;monthSwipeStartY=t.clientY;
},{passive:true});
viewsRoot.addEventListener("touchend",e=>{
  if(monthSwipeBlocked || !MONTH_SWIPE_VIEWS.includes(activeView) || !e.changedTouches.length){monthSwipeBlocked=false;return;}
  const t=e.changedTouches[0],dx=t.clientX-monthSwipeStartX,dy=t.clientY-monthSwipeStartY;
  monthSwipeBlocked=false;
  if(Math.abs(dx)<58 || Math.abs(dx)<=Math.abs(dy)*1.25) return;
  moveMonthFromSwipe(dx>0 ? -1 : 1);
},{passive:true});
// v1.9.0 — Swipe verso destra nelle sotto-pagine: la pagina segue il dito
// e, superata la soglia, si torna alla sezione di origine (Home o R&P).
(function(){
  let g=null;
  const html=document.documentElement;
  const blocked=t=>t.closest("input,textarea,select,[contenteditable='true'],.chart-wrap,.sheet,.movement-action-overlay,.lp-popup,#overlayRoot,dialog");
  document.addEventListener("touchstart",e=>{
    g=null;
    if(!isSubView(activeView) || e.touches.length!==1 || overlayRoot.querySelector(".sheet")) return;
    if(blocked(e.target) || canScrollLeftWithin(e.target,document.body)) return;
    const t=e.touches[0];
    g={x:t.clientX,y:t.clientY,lastX:t.clientX,lastT:performance.now(),v:0,active:false,dead:false,view:document.querySelector(`.view[data-view="${activeView}"]`)};
  },{passive:true});
  document.addEventListener("touchmove",e=>{
    if(!g || g.dead || !g.view) return;
    const t=e.touches[0],dx=t.clientX-g.x,dy=t.clientY-g.y;
    if(!g.active){
      if(Math.abs(dy)>10 && Math.abs(dy)>=Math.abs(dx)){g.dead=true;return;}
      if(dx<-10){g.dead=true;return;}
      if(dx<12 || dx<Math.abs(dy)*1.3) return;
      g.active=true; g.view.classList.add("view-dragging"); html.classList.add("back-swiping");
    }
    e.preventDefault();
    const now=performance.now();
    g.v=(t.clientX-g.lastX)/Math.max(1,now-g.lastT); g.lastX=t.clientX; g.lastT=now;
    const x=Math.max(0,dx);
    g.view.style.transform=`translateX(${x}px)`;
    g.view.style.opacity=String(1-Math.min(x,420)/1000);
  },{passive:false});
  function end(e){
    if(!g) return;
    const s=g; g=null;
    if(!s.active) return;
    const endX=e.changedTouches && e.changedTouches[0] ? e.changedTouches[0].clientX : s.lastX;
    const dx=endX-s.x;
    s.view.classList.remove("view-dragging");
    // Evita che il rilascio del dito apra la riga sotto.
    const stop=ev=>{ev.stopPropagation();ev.preventDefault();};
    document.addEventListener("click",stop,true);
    setTimeout(()=>document.removeEventListener("click",stop,true),350);
    const commit=dx>window.innerWidth*0.3 || (s.v>0.45 && dx>40);
    s.view.style.transition="transform .2s cubic-bezier(.2,.8,.2,1), opacity .2s ease";
    if(commit){
      s.view.style.transform="translateX(100%)"; s.view.style.opacity="0";
      setTimeout(()=>{s.view.style.transition="";s.view.style.transform="";s.view.style.opacity="";html.classList.remove("back-swiping");goBack();},200);
    }else{
      s.view.style.transform=""; s.view.style.opacity="";
      setTimeout(()=>{s.view.style.transition="";html.classList.remove("back-swiping");},220);
    }
  }
  document.addEventListener("touchend",end,{passive:true});
  document.addEventListener("touchcancel",end,{passive:true});
})();
// v1.9.0 — Menu azioni e scelta R/P: si chiudono anche con swipe in basso o a destra.
function bindOverlaySwipeDismiss(overlay){
  const menu=overlay.querySelector(".movement-action-menu"); if(!menu) return;
  let st=null;
  menu.addEventListener("touchstart",e=>{if(e.touches.length===1){const t=e.touches[0];st={x:t.clientX,y:t.clientY,axis:null};}},{passive:true});
  menu.addEventListener("touchmove",e=>{
    if(!st) return; const t=e.touches[0],dx=t.clientX-st.x,dy=t.clientY-st.y;
    if(!st.axis){ if(dy>10&&dy>Math.abs(dx)) st.axis="y"; else if(dx>10&&dx>Math.abs(dy)) st.axis="x"; else if(Math.abs(dx)>10||dy<-10){st=null;return;} else return; menu.style.transition="none"; }
    e.preventDefault();
    menu.style.transform=st.axis==="y"?`translateY(${Math.max(0,dy)}px)`:`translateX(${Math.max(0,dx)}px)`;
  },{passive:false});
  menu.addEventListener("touchend",e=>{
    if(!st||!st.axis){st=null;return;} const t=e.changedTouches[0],d=st.axis==="y"?t.clientY-st.y:t.clientX-st.x,ax=st.axis; st=null;
    menu.style.transition="transform .2s ease";
    if(d>80){menu.style.transform=ax==="y"?"translateY(110%)":"translateX(110%)";overlay.classList.remove("show");setTimeout(()=>overlay.remove(),200);}
    else menu.style.transform="";
  },{passive:true});
}
document.querySelectorAll("#txTypeToggle [data-tx-type]").forEach(btn=>btn.addEventListener("click",()=>{txFilter=btn.dataset.txType;txVisibleLimit=TX_PAGE_SIZE;document.querySelectorAll("#txTypeToggle .type-opt").forEach(x=>x.classList.toggle("active",x===btn));renderTransactionsView();}));
document.getElementById("txSearchInput").addEventListener("input",e=>{
  const value=e.target.value.trim();
  clearTimeout(txSearchTimer);
  txSearchTimer=setTimeout(()=>{txSearchQuery=value;txVisibleLimit=TX_PAGE_SIZE;renderTransactionsView();},180);
});
document.getElementById("loadMoreTxBtn")?.addEventListener("click",()=>{txVisibleLimit+=TX_PAGE_SIZE;renderTransactionsView();});
document.getElementById("toggleCustomRange").addEventListener("click",()=>{const el=document.getElementById("txCustomRange");el.hidden=!el.hidden;});
document.getElementById("txDateFrom").addEventListener("change",e=>{txDateFrom=e.target.value;txVisibleLimit=TX_PAGE_SIZE;renderTransactionsView();});
document.getElementById("txDateTo").addEventListener("change",e=>{txDateTo=e.target.value;txVisibleLimit=TX_PAGE_SIZE;renderTransactionsView();});
document.getElementById("clearCustomRange").addEventListener("click",()=>{txDateFrom="";txDateTo="";txVisibleLimit=TX_PAGE_SIZE;document.getElementById("txDateFrom").value="";document.getElementById("txDateTo").value="";renderTransactionsView();});
document.getElementById("backToHomeTx").addEventListener("click",()=>switchView("home"));
document.getElementById("seeAllTx").addEventListener("click", ()=> {periodModes.transactions=periodModes.home;openSubView("transactions");});
document.getElementById("coupleSharedAll")?.addEventListener("click", ()=> openSubView("transactions"));
/* v1.49.0 — Sezioni che si aprono e chiudono (Saldi). Lo stato resta sul telefono. */
function setupAccordions(){
  let st={}; try{ st=JSON.parse(localStorage.getItem("noidue_acc")||"{}")||{}; }catch(e){}
  document.querySelectorAll(".section-block[data-acc]").forEach(sec=>{
    const key=sec.dataset.acc, head=sec.querySelector(".section-head"); if(!head||sec._acc) return; sec._acc=true;
    const closed=key in st?!!st[key]:sec.dataset.accDefault==="closed";
    sec.classList.toggle("acc-closed",closed);
    const btn=document.createElement("button"); btn.type="button"; btn.className="acc-chev"; btn.setAttribute("aria-label","Apri o chiudi la sezione"); btn.setAttribute("aria-expanded",String(!closed));
    btn.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>`;
    head.appendChild(btn);
    const toggle=()=>{ const c=!sec.classList.contains("acc-closed"); sec.classList.toggle("acc-closed",c); btn.setAttribute("aria-expanded",String(!c));
      let s={}; try{ s=JSON.parse(localStorage.getItem("noidue_acc")||"{}")||{}; }catch(e){} s[key]=c; try{ localStorage.setItem("noidue_acc",JSON.stringify(s)); }catch(e){} };
    btn.addEventListener("click",e=>{ e.stopPropagation(); toggle(); });
    head.addEventListener("click",e=>{ if(e.target.closest("button,a,input,select,label")) return; toggle(); });
  });
}
setupAccordions();
document.getElementById("settleAlertBtn")?.addEventListener("click",e=>{
  const T=Number(state.couple.settleAlert)||0;
  openPick(e.currentTarget,"Avvisami quando il debito supera",[0,20,50,100,200,500].map(v=>({key:String(v),label:v?`${v} €`:"Mai",emoji:v?"🔔":"🔕",active:v===T})),k=>{
    const v=Number(k)||0; if(v>0) state.couple.settleAlert=v; else delete state.couple.settleAlert;
    persist(); renderCouple(); showToast(v?`Ti avviso quando chi deve supera ${v} €`:"Avviso del rimborso spento");
  });
});
document.getElementById("txPeriodBtn")?.addEventListener("click",()=>openPeriodPicker("transactions"));

function closePeriodMenu(){document.getElementById("periodMenu").hidden=true;document.getElementById("monthLabel").setAttribute("aria-expanded","false");}
document.getElementById("monthLabel").addEventListener("click",()=>{
  openPeriodPicker();
});
document.getElementById("periodX").addEventListener("click",()=>setPeriodMode("all"));
document.getElementById("backToCurrentMonth")?.addEventListener("click",()=>{
  const today=new Date();
  viewYear=today.getFullYear();viewMonth=today.getMonth();viewDay=today.getDate();
  periodModes[activeView]="month";txVisibleLimit=TX_PAGE_SIZE;closeDatePicker();closePeriodMenu();renderAll();
});
/* v1.17.0 — Tieni premuto sul titolo: menu veloce dei mesi (come in Bilancio), con "Tutti i movimenti". */
/* lpOutside, closeLongPressPopup e bindLongPress ora sono in suite.js (comuni a Bilancio e Noi Due). */
function showMonthQuickPicker(anchor){
  closeLongPressPopup();
  const pop=document.createElement("div");
  pop.className="lp-popup mp-popup";pop.id="lpPopup";pop.setAttribute("role","dialog");pop.setAttribute("aria-label","Scegli il mese");
  const all=periodModes[activeView]==="all", today=new Date();
  const baseY=all?today.getFullYear():viewYear, baseM=all?today.getMonth():viewMonth;
  const items=[];
  for(let i=-3;i<=3;i++){ const d=new Date(baseY,baseM+i,1); items.push({y:d.getFullYear(),m:d.getMonth(),cur:!all&&i===0,now:d.getFullYear()===today.getFullYear()&&d.getMonth()===today.getMonth()}); }
  const rows=items.map(it=>`<button type="button" class="mp-row${it.cur?" active":""}" data-y="${it.y}" data-m="${it.m}"><b>${MESI[it.m]}</b><small>${it.now?"questo mese · ":""}${it.y}</small></button>`).join("");
  pop.innerHTML=`<div class="lp-head">Scegli il mese</div><div class="mp-list"><button type="button" class="mp-row mp-all${all?" active":""}" data-all><b>Tutti i movimenti</b><small>senza filtro</small></button>${rows}</div>`;
  document.body.appendChild(pop);
  pop.querySelector("[data-all]").addEventListener("click",()=>{ periodModes[activeView]="all"; txVisibleLimit=TX_PAGE_SIZE; closeLongPressPopup(); renderAll(); });
  pop.querySelectorAll("[data-m]").forEach(b=>b.addEventListener("click",()=>{
    viewYear=Number(b.dataset.y);viewMonth=Number(b.dataset.m);
    viewDay=Math.min(viewDay||1,new Date(viewYear,viewMonth+1,0).getDate());
    periodModes[activeView]="month";txVisibleLimit=TX_PAGE_SIZE;closeLongPressPopup();renderAll();
  }));
  const r=anchor.getBoundingClientRect(), vw=window.innerWidth, vh=window.innerHeight;
  const w=Math.min(250,vw-24); pop.style.width=w+"px";
  const left=Math.min(Math.max(12,r.left+r.width/2-w/2),vw-w-12);
  const ph=pop.offsetHeight;
  let top=r.bottom+8;
  if(top+ph>vh-90) top=Math.max(12,r.top-ph-8);
  pop.style.left=left+"px"; pop.style.top=top+"px";
  requestAnimationFrame(()=>pop.classList.add("show"));
  setTimeout(()=>{
    document.addEventListener("pointerdown",lpOutside,true);
    window.addEventListener("scroll",closeLongPressPopup,{once:true,capture:true});
  },0);
}
bindLongPress(document.getElementById("monthLabel"),()=>showMonthQuickPicker(document.getElementById("monthLabel")));
/* v1.7.0 — Selettore del periodo (Home, R&P, Tutti i movimenti):
   - tocca il titolo del mese per vedere i 12 mesi e cambiare mese/anno;
   - "Tutto il mese" mostra il mese intero;
   - tocca un giorno = solo quel giorno; tocca un secondo giorno = periodo dal primo al secondo; poi "Mostra". */
function renderMonthsGrid(container,year,currentY,currentM,onPick){
  container.innerHTML=MESI_BREVI.map((m,i)=>`<button type="button" class="pp-month${year===currentY&&i===currentM?" selected":""}${year===new Date().getFullYear()&&i===new Date().getMonth()?" today":""}" data-m="${i}">${m}</button>`).join("");
  container.querySelectorAll("[data-m]").forEach(b=>b.addEventListener("click",()=>onPick(Number(b.dataset.m))));
}
function yearsRange(){
  const now=new Date().getFullYear();
  const years=[...state.transactions.map(t=>t.date),...state.planned.map(p=>p.date),...state.recurring.map(r=>r.startDate)].filter(Boolean).map(d=>parseInt(d.slice(0,4),10)).filter(Number.isFinite);
  const min=Math.min(now-5,...years), max=Math.max(now+5,...years);
  const out=[];for(let y=min;y<=max;y++)out.push(y);return out;
}
function renderYearsGrid(container,currentY,onPick){
  const nowY=new Date().getFullYear();
  container.innerHTML=yearsRange().map(y=>`<button type="button" class="pp-month pp-year${y===currentY?" selected":""}${y===nowY?" today":""}" data-y="${y}">${y}</button>`).join("");
  container.querySelectorAll("[data-y]").forEach(b=>b.addEventListener("click",()=>onPick(Number(b.dataset.y))));
  const sel=container.querySelector(".selected"); if(sel) sel.scrollIntoView({block:"center"});
}
/* Calendario sempre di 6 settimane (42 caselle): stessa altezza per mesi di 28, 29, 30 o 31 giorni. */
function padCalendarGrid(grid,lead,days){
  // v1.9.1: completa solo l'ultima settimana (niente riga vuota in fondo).
  const total=Math.ceil((lead+days)/7)*7;
  for(let i=lead+days;i<total;i++){const b=document.createElement("div");b.className="calendar-cell empty";grid.appendChild(b);}
}
function openPeriodPicker(view=activeView,opts=null){
  const target=view;
  let pYear=viewYear,pMonth=viewMonth,level="days";
  const mode=opts?"range":(periodModes[target]||"month");
  let selStart=opts?opts.from:mode==="day"?selectedDate():mode==="range"?periodRange.from:null;
  let selEnd=opts?(opts.to!==opts.from?opts.to:null):mode==="range"?periodRange.to:null;
  if(opts && opts.to){const d=new Date(opts.to+"T00:00:00");pYear=d.getFullYear();pMonth=d.getMonth();}
  else if(mode==="range" && periodRange.from){const d=new Date(periodRange.from+"T00:00:00");pYear=d.getFullYear();pMonth=d.getMonth();}
  openSheet("tpl-period-picker",(node)=>{
    const closeBtn=node.querySelector("[data-close]");
    const title=node.querySelector("#ppTitle"), days=node.querySelector("#ppDays"), months=node.querySelector("#ppMonths");
    const hint=node.querySelector("#ppHint"), apply=node.querySelector("#ppApply"), whole=node.querySelector("#ppWholeMonth");
    function paint(){
      const showMonths=level!=="days";
      title.innerHTML=level==="days"?`${MESI[pMonth]} ${pYear} <span class="pp-caret">▾</span>`:level==="months"?`${pYear} <span class="pp-caret">▾</span>`:`Scegli l'anno`;
      days.hidden=showMonths; months.hidden=!showMonths; months.classList.toggle("is-years",level==="years");
      whole.textContent=`Tutto ${MESI[pMonth].toLowerCase()}`;
      whole.classList.toggle("active",!opts && mode==="month" && !selStart && pYear===viewYear && pMonth===viewMonth);
      if(!opts && periodModes[target]==="all") whole.classList.remove("active");
      if(level==="months"){
        renderMonthsGrid(months,pYear,viewYear,viewMonth,(m)=>{pMonth=m;level="days";paint();});
      }else if(level==="years"){
        renderYearsGrid(months,pYear,(y)=>{pYear=y;level="months";paint();});
      }else{
        const grid=node.querySelector("#ppGrid");grid.innerHTML="";
        const lead=(new Date(pYear,pMonth,1).getDay()+6)%7, n=new Date(pYear,pMonth+1,0).getDate();
        const info=buildCalendarDayInfo(pYear,pMonth), todayStr=todayISO();
        for(let i=0;i<lead;i++){const b=document.createElement("div");b.className="calendar-cell empty";grid.appendChild(b);}
        for(let d=1;d<=n;d++){
          const iso=`${pYear}-${pad2(pMonth+1)}-${pad2(d)}`;
          const isStart=iso===selStart, isEnd=iso===selEnd, inside=selStart&&selEnd&&iso>selStart&&iso<selEnd;
          const cell=document.createElement("button");cell.type="button";
          cell.className="calendar-cell"+(iso===todayStr?" today":"")+(isStart||isEnd?" selected":"")+(inside?" in-range":"")+(isStart&&selEnd?" range-start":"")+(isEnd?" range-end":"");
          // v1.17.0 — come in Bilancio: un pallino sotto il giorno, qui con il colore di chi ha pagato.
          const di=info[iso];
          const dots=di?["a","b","joint"].filter(k=>di[k]).map(k=>`<span class="cal-dot" style="background:${safeColor(personColor(k))}"></span>`).join("")+(di.settle?'<span class="cal-dot settle"></span>':""):"";
          const amt=di&&di.total>0?`<span class="cal-amt">${balancesHidden?"••":Math.round(di.total)}</span>`:"";
          cell.innerHTML=`<span class="cal-day-num">${d}</span>${amt}<span class="cal-dots">${dots}</span>`;
          if(di&&di.total>0) cell.classList.add("has-real");
          cell.setAttribute("aria-label",`${d} ${MESI[pMonth]} ${pYear}`);
          cell.addEventListener("click",()=>{
            if(!selStart || selEnd){selStart=iso;selEnd=null;}
            else if(iso===selStart){selEnd=null;}
            else if(iso<selStart){selEnd=selStart;selStart=iso;}
            else selEnd=iso;
            paint();
          });
          grid.appendChild(cell);
        }
        padCalendarGrid(grid,lead,n);
        // Legenda e totale del mese, come nel calendario spese.
        let lg=days.querySelector(".pp-legend"); if(!lg){ lg=document.createElement("div"); lg.className="calendar-legend pp-legend"; days.appendChild(lg); }
        lg.innerHTML=["a","b","joint"].map(k=>`<span class="cal-leg-item"><span class="dot" style="background:${safeColor(personColor(k))}"></span>${escapeHtml(personName(k))}</span>`).join("")+`<span class="cal-leg-item"><span class="dot" style="background:#e8a33d"></span>Rimborso</span>`;
        const monthTot=Object.values(info).reduce((t,x)=>t+(x.total||0),0);
        let mt=days.querySelector(".pp-month-total"); if(!mt){ mt=document.createElement("p"); mt.className="pp-month-total"; days.appendChild(mt); }
        mt.textContent=monthTot>0?`Spese di ${MESI[pMonth].toLowerCase()}: ${balancesHidden?"••••":fmt(monthTot)}`:`Nessuna spesa a ${MESI[pMonth].toLowerCase()}`;
        node.style.setProperty("--pp-h",days.offsetHeight+"px");
      }
      if(!selStart){hint.textContent="Tocca un giorno, oppure due giorni per un periodo.";apply.disabled=true;apply.textContent="Mostra";}
      else if(!selEnd){hint.textContent=`${shortDate(selStart,true)} · tocca un altro giorno per scegliere un periodo`;apply.disabled=false;apply.textContent="Mostra giorno";}
      else{hint.textContent=`Dal ${shortDate(selStart)} al ${shortDate(selEnd,true)}`;apply.disabled=false;apply.textContent="Mostra periodo";}
    }
    // Tocca il titolo: giorni → mesi → anni (e dagli anni si torna ai mesi).
    title.addEventListener("click",()=>{level=level==="days"?"months":level==="months"?"years":"months";paint();});
    node.querySelector("#ppPrev").addEventListener("click",()=>{if(level!=="days")pYear--;else{pMonth--;if(pMonth<0){pMonth=11;pYear--;}}paint();});
    node.querySelector("#ppNext").addEventListener("click",()=>{if(level!=="days")pYear++;else{pMonth++;if(pMonth>11){pMonth=0;pYear++;}}paint();});
    if(!opts && (target==="home"||target==="transactions")){
      // v1.17.0 — "Tutti i movimenti" sta in alto: in basso restano due pulsanti come in Bilancio.
      const allBtn=document.createElement("button"); allBtn.type="button"; allBtn.className="pp-all-chip"; allBtn.textContent="Tutti i movimenti";
      allBtn.classList.toggle("active",periodModes[target]==="all");
      allBtn.addEventListener("click",()=>{ periodModes[target]="all"; txVisibleLimit=TX_PAGE_SIZE; closeBtn.click(); renderAll(); });
      closeBtn.before(allBtn);
    }
    whole.addEventListener("click",()=>{
      if(opts){const last=new Date(pYear,pMonth+1,0).getDate();closeBtn.click();opts.onApply({from:`${pYear}-${pad2(pMonth+1)}-01`,to:`${pYear}-${pad2(pMonth+1)}-${pad2(last)}`});return;}
      viewYear=pYear;viewMonth=pMonth;viewDay=Math.min(viewDay||1,new Date(pYear,pMonth+1,0).getDate());
      periodModes[target]="month";txVisibleLimit=TX_PAGE_SIZE;closeBtn.click();renderAll();
    });
    apply.addEventListener("click",()=>{
      if(!selStart) return;
      if(opts){const r={from:selStart,to:selEnd||selStart};closeBtn.click();opts.onApply(r);return;}
      const d=new Date(selStart+"T00:00:00");viewYear=d.getFullYear();viewMonth=d.getMonth();viewDay=d.getDate();
      if(selEnd){periodRange={from:selStart,to:selEnd};periodModes[target]="range";}
      else periodModes[target]="day";
      txVisibleLimit=TX_PAGE_SIZE;closeBtn.click();renderAll();
    });
    paint();
  });
}
function setPeriodMode(mode){
  if(mode===periodModes[activeView]) return;
  if(mode==="day"){
    const today=new Date();
    if(viewYear===today.getFullYear()&&viewMonth===today.getMonth()) viewDay=today.getDate();
    else viewDay=Math.min(viewDay||1,new Date(viewYear,viewMonth+1,0).getDate());
  }
  periodModes[activeView]=mode;txVisibleLimit=TX_PAGE_SIZE;closeDatePicker();renderAll();
}
document.querySelectorAll("[data-period-set]").forEach(b=>b.addEventListener("click",()=>{
  const mode=b.dataset.periodSet;
  if(mode===periodModes[activeView]) return;
  if(mode==="day"){
    const today=new Date();
    if(viewYear===today.getFullYear()&&viewMonth===today.getMonth()) viewDay=today.getDate();
    else viewDay=Math.min(viewDay||1,new Date(viewYear,viewMonth+1,0).getDate());
  }
  periodModes[activeView]=mode;txVisibleLimit=TX_PAGE_SIZE;closeDatePicker();renderAll();
}));
document.addEventListener("click",e=>{if(!e.target.closest(".period-picker"))closePeriodMenu();});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closePeriodMenu();});
document.querySelectorAll("[data-period]").forEach(b=>b.addEventListener("click",()=>{
  const today=new Date();
  viewYear=today.getFullYear();viewMonth=today.getMonth();viewDay=today.getDate();
  periodModes[activeView]="day";closeDatePicker();closePeriodMenu();renderAll();
}));
function closeDatePicker(){
  document.getElementById("dateField").hidden=true;
  document.getElementById("chooseDay").setAttribute("aria-expanded","false");
}
document.getElementById("chooseDay").addEventListener("click",()=>{
  const field=document.getElementById("dateField");field.hidden=!field.hidden;
  document.getElementById("chooseDay").setAttribute("aria-expanded",String(!field.hidden));
  if(!field.hidden){
    const input=document.getElementById("periodDate");input.focus();
    if(input.showPicker){try{input.showPicker();}catch(e){/* The visible date field remains usable. */}}
  }
});
document.getElementById("backToMonth").addEventListener("click",()=>{
  periodModes[activeView]="month";closeDatePicker();closePeriodMenu();renderAll();
});
document.getElementById("periodDate").addEventListener("change",e=>{
  if(!/^\d{4}-\d{2}-\d{2}$/.test(e.target.value))return;
  const [y,m,d]=e.target.value.split("-").map(Number);viewYear=y;viewMonth=m-1;viewDay=d;
  periodModes[activeView]="day";closeDatePicker();renderAll();
});
function movePeriod(delta){
  txVisibleLimit=TX_PAGE_SIZE;
  if(periodModes[activeView]==="day"){
    const d=new Date(viewYear,viewMonth,viewDay+delta);viewYear=d.getFullYear();viewMonth=d.getMonth();viewDay=d.getDate();
  }else{
    const d=new Date(viewYear,viewMonth+delta,1);viewYear=d.getFullYear();viewMonth=d.getMonth();viewDay=Math.min(viewDay,new Date(viewYear,viewMonth+1,0).getDate());
  }
  closePeriodMenu();renderAll();
}
document.getElementById("prevMonth").addEventListener("click",()=>movePeriod(-1));
document.getElementById("nextMonth").addEventListener("click",()=>movePeriod(1));

/* ---------------- Tema chiaro/scuro/sistema ---------------- */
document.querySelectorAll("#themeModeToggle .type-opt").forEach(opt=>{
  opt.addEventListener("click", ()=>{
    currentThemeMode = opt.dataset.themeMode;
    safeSetLocalStorage(THEME_KEY, currentThemeMode,{notify:false});
    applyTheme(currentThemeMode);
  });
});

document.querySelectorAll("[data-chart-info]").forEach(btn=>btn.addEventListener("click",()=>openChartInfo(btn.dataset.chartInfo)));

/* ---------------- Sheet / overlay system ---------------- */
const overlayRoot = document.getElementById("overlayRoot");
function canScrollLeftWithin(el,root){
  for(let n=el;n && n!==root && n!==document.body;n=n.parentElement){
    if(n.scrollWidth>n.clientWidth+2 && n.scrollLeft>0){
      const ox=getComputedStyle(n).overflowX;
      if(ox==="auto"||ox==="scroll") return true;
    }
  }
  return false;
}
/* v1.23.0 — Il dito è partito dentro una striscia che scorre di lato (es. le liste in Home)?
   Allora quel movimento è suo: niente cambio mese e niente ritorno indietro. */
function insideHScroller(el,root){
  for(let n=el;n && n!==root && n!==document.body;n=n.parentElement){
    if(n.scrollWidth>n.clientWidth+2){
      const ox=getComputedStyle(n).overflowX;
      if(ox==="auto"||ox==="scroll") return true;
    }
  }
  return false;
}
function openSheet(templateId, setup){
  const tpl = document.getElementById(templateId);
  const backdrop = document.createElement("div");
  backdrop.className = "overlay-backdrop";
  const node = tpl.content.firstElementChild.cloneNode(true);
  overlayRoot.appendChild(backdrop);
  overlayRoot.appendChild(node);
  overlayRoot.style.pointerEvents = "auto";
  document.documentElement.classList.add("sheet-open");
  /* v1.50.0 — Accessibilità: il pannello è una finestra (role=dialog) con il suo titolo; all'apertura VoiceOver parte
     dal titolo e alla chiusura torna al pulsante che l'aveva aperto. Esc lo chiude (tastiera esterna). */
  const opener=document.activeElement&&document.activeElement!==document.body?document.activeElement:null;
  node.setAttribute("role","dialog"); node.setAttribute("aria-modal","true");
  const sheetTitle=node.querySelector(".sheet-head h3, .sheet-head h2, h3, h2");
  if(sheetTitle){ if(!sheetTitle.id) sheetTitle.id="sheetTitle-"+uid(); node.setAttribute("aria-labelledby",sheetTitle.id); }
  node.addEventListener("keydown",e=>{ const all=overlayRoot.querySelectorAll(".sheet"); if(e.key==="Escape"&&node===all[all.length-1]){ e.preventDefault(); close(false); } });

  let closing=false;
  function finishClose(){
    backdrop.remove();
    node.remove();
    overlayRoot.style.pointerEvents = overlayRoot.querySelector(".sheet") ? "auto" : "none";
    if(!overlayRoot.querySelector(".sheet")) document.documentElement.classList.remove("sheet-open");
    if(typeof ndPresenceSync==="function") setTimeout(ndPresenceSync,0); // v1.51.0 — F13: chiusa la lista, non si è più "in Spesa"
    try{ if(opener&&document.contains(opener)&&!overlayRoot.contains(document.activeElement)) opener.focus({preventScroll:true}); }catch(e){}
  }
  function close(fromSwipe=false,speed=0){
    if(closing) return;
    closing=true;
    node.classList.remove("dragging");
    node.style.transition="";
    backdrop.style.transition="";
    backdrop.style.opacity="";
    let wait=280;
    if(fromSwipe){
      /* v1.29.0 — Chiusura col dito: il pannello continua alla velocità del gesto e finisce
         in fretta (prima ripartiva con la curva lenta da 0,28 s e sembrava al rallentatore).
         Durante l'uscita si spegne la sfocatura, che su iPhone appesantisce l'animazione. */
      const horiz=fromSwipe==="x";
      const m=/translate[XY]\((-?[\d.]+)px\)/.exec(node.style.transform||"");
      const done=m?Math.max(0,parseFloat(m[1])):0;
      const total=horiz?node.offsetWidth:node.offsetHeight;
      const rest=Math.max(0,total+24-done);
      const v=Math.max(1.4,Math.abs(speed)||0);                 // px per millisecondo
      wait=Math.round(Math.min(240,Math.max(120,rest/v)));
      node.classList.add("sheet-leaving");
      node.style.transition=`transform ${wait}ms cubic-bezier(.3,.6,.55,1)`;
      backdrop.style.transition=`opacity ${wait}ms linear`;
      node.style.transform=horiz?`translateX(${total+24}px)`:`translateY(${total+24}px)`;
      backdrop.classList.remove("show");
      backdrop.style.opacity="0";
    }else{
      node.style.transform="";
      node.classList.remove("show");
      backdrop.classList.remove("show");
    }
    setTimeout(finishClose, wait+20);
  }
  node._close=()=>close(false);
  backdrop.addEventListener("click", ()=>close(false));
  node.querySelectorAll("[data-close]").forEach(b=> b.addEventListener("click", ()=>close(false)));

  // Bottom-sheet gesture: quando il pannello è già in cima, uno swipe verso il
  // basso può iniziare dalla maniglia, dall'intestazione o dalla parte visibile
  // del contenuto. Il foglio segue il dito e si chiude per distanza o velocità.
  let touch=null;
  const resetDrag=()=>{
    touch=null;
    node.classList.remove("dragging");
    node.style.transform="";
    backdrop.style.opacity="";
  };
  node.addEventListener("touchstart", e=>{
    if(closing || e.touches.length!==1) return;
    const t=e.touches[0];
    touch={
      x:t.clientX,
      y:t.clientY,
      lastY:t.clientY,
      lastTime:performance.now(),
      velocityY:0,
      active:false,
      cancelled:false,
      canPull:node.scrollTop<=1 || Boolean(e.target.closest(".sheet-handle, .sheet-head")),
      canX:!e.target.closest("input,textarea,select,[contenteditable='true'],.chart-wrap,.donut-wrap,svg") && !canScrollLeftWithin(e.target,node),
      axis:null,lastX:t.clientX,velocityX:0
    };
  }, {passive:true});
  node.addEventListener("touchmove", e=>{
    if(!touch || touch.cancelled || e.touches.length!==1) return;
    const t=e.touches[0];
    const dx=t.clientX-touch.x;
    const dy=t.clientY-touch.y;

    // Lascia funzionare normalmente scroll verso l'alto e gesti orizzontali.
    if(!touch.active && touch.canX && dx>12 && dx>Math.abs(dy)*1.3){
      touch.active=true; touch.axis="x";
      node.classList.add("dragging");
    }
    if(touch.axis==="x"){
      e.preventDefault();
      const nowX=performance.now();
      touch.velocityX=(t.clientX-touch.lastX)/Math.max(1,nowX-touch.lastTime);
      touch.lastX=t.clientX; touch.lastTime=nowX;
      const x=Math.max(0,dx);
      node.style.transform=`translateX(${x}px)`;
      backdrop.style.opacity=String(Math.max(0.12,1-Math.min(x,420)/520));
      return;
    }
    if(!touch.active){
      if(Math.abs(dx)>Math.abs(dy)+4){ if(dx<0||!touch.canX) touch.cancelled=true; return; }
      if(dy<0){ touch.cancelled=true; return; }
      if(dy<7) return;
      if(!(touch.canPull && node.scrollTop<=1)){ touch.cancelled=true; return; }
      touch.active=true;
      node.classList.add("dragging");
    }

    e.preventDefault();
    const distance=Math.max(0,dy);
    const now=performance.now();
    const dt=Math.max(1,now-touch.lastTime);
    touch.velocityY=(t.clientY-touch.lastY)/dt;
    touch.lastY=t.clientY;
    touch.lastTime=now;

    // Una lieve resistenza rende naturale il trascinamento oltre ~300 px.
    const translated=distance<=300 ? distance : 300+(distance-300)*0.35;
    node.style.transform=`translateY(${translated}px)`;
    backdrop.style.opacity=String(Math.max(0.12,1-Math.min(distance,420)/520));
  }, {passive:false});
  node.addEventListener("touchend", e=>{
    if(!touch) return;
    const t=e.changedTouches[0];
    if(touch.axis==="x"){
      const dxEnd=t.clientX-touch.x, flickX=touch.velocityX>0.5 && dxEnd>36, touch0vx=touch.velocityX;
      touch=null;
      if(dxEnd>100 || flickX){ close("x",touch0vx); return; }
      node.classList.remove("dragging");
      node.style.transform="";
      backdrop.style.opacity="";
      return;
    }
    const dy=t.clientY-touch.y;
    const fastFlick=touch.velocityY>0.55 && dy>32;
    const shouldClose=touch.active && (dy>92 || fastFlick);
    const wasActive=touch.active, vy=touch.velocityY;
    touch=null;

    if(shouldClose){
      close(true,vy);
      return;
    }
    if(wasActive){
      node.classList.remove("dragging");
      node.style.transform="";
      backdrop.style.opacity="";
    }
  }, {passive:true});
  node.addEventListener("touchcancel", resetDrag, {passive:true});

  requestAnimationFrame(()=>{
    backdrop.classList.add("show");
    node.classList.add("show");
    // il titolo prende lo stato attivo solo se il pannello non ha già messo il cursore in un campo
    if(sheetTitle&&!node.contains(document.activeElement)){ sheetTitle.setAttribute("tabindex","-1"); try{ sheetTitle.focus({preventScroll:true}); }catch(e){} }
  });

  if(typeof setup === "function") setup(node, close);
  return { node, close };

}

/* ---------------- Noi Due — vista Coppia, rimborsi e impostazioni ---------------- */
function coupleDetailRows(t){
  if(t.isBalanceAdjustment) return "";
  if(t.type==="transfer"){
    if(!isCoupleSettle(t)) return "";
    const alloc=t.settleAlloc?Object.entries(t.settleAlloc).filter(([,v])=>Math.abs(v)>=0.005).map(([g,v])=>`${groupLabel(g)} ${fmt(Math.abs(v))}`).join(", "):groupLabel(groupOf(t));
    return `<div class="tx-detail-row"><span class="k">Rimborso</span><span class="v">${escapeHtml(personName(accOwner(t.accountId)))} → ${escapeHtml(personName(accOwner(t.toAccountId)))}</span></div>
      <div class="tx-detail-row"><span class="k">${t.settleAlloc?"Gruppi":"Gruppo"}</span><span class="v">${escapeHtml(alloc)}</span></div>`;
  }
  const owner=accOwner(t.accountId), v=txDebt(t);
  const payer=owner==="a"||owner==="b"?personName(owner):"Cassa comune";
  return `<div class="tx-detail-row"><span class="k">Gruppo</span><span class="v">${escapeHtml(groupLabel(groupOf(t)))}</span></div>
    <div class="tx-detail-row"><span class="k">${t.type==="income"?"Ricevuto da":"Pagato da"}</span><span class="v">${escapeHtml(payer)}</span></div>
    <div class="tx-detail-row"><span class="k">Divisione</span><span class="v">${escapeHtml(splitLabel(t))}</span></div>
    ${Math.abs(v)>=0.005?`<div class="tx-detail-row"><span class="k">Effetto sul saldo</span><span class="v">${escapeHtml(txEffect(t)?.text||debtSentence(v))}</span></div>`:""}`;
}
function paintAvatar(el,k){ if(!el) return; el.textContent=personInitial(k); el.style.background=personColor(k); }
function renderCoupleStrip(){
  const bal=coupleBalance();
  paintAvatar(document.getElementById("stripAvA"),"a");
  paintAvatar(document.getElementById("stripAvB"),"b");
  const who=document.getElementById("stripWho"), amt=document.getElementById("stripAmount");
  if(!who||!amt) return;
  if(Math.abs(bal)<0.005){ who.textContent="Tra voi due"; amt.textContent="Siete in pari"; amt.style.color=""; return; }
  const debtor=bal>0?"b":"a";
  who.textContent=`${personName(debtor)} deve a ${personName(otherPerson(debtor))}`;
  amt.textContent=balancesHidden?"••••":fmt(Math.abs(bal));
  amt.style.color=personColor(otherPerson(debtor));
}
function renderCouple(){
  renderCoupleStrip();
  renderCoupleBubbles();
  const view=document.getElementById("view-coppia");
  if(!view) return;
  const bal=coupleBalance();
  paintAvatar(document.getElementById("coupleAvA"),"a");
  paintAvatar(document.getElementById("coupleAvB"),"b");
  view.style.setProperty("--ca",personColor("a"));
  view.style.setProperty("--cb",personColor("b"));
  const who=document.getElementById("coupleWho"), amount=document.getElementById("coupleAmount");
  const o=oweInfo(bal);
  who.textContent=o.label;
  amount.textContent=o.even?(balancesHidden?"••••":fmt(0)):o.amt;
  amount.classList.remove("nd-tone-in","nd-tone-out","nd-tone-even"); amount.classList.add("nd-tone-"+o.tone); amount.style.color="";
  setEyeIcon(document.getElementById("toggleCoupleBalance"),balancesHidden);
  { const settlesAll=state.transactions.filter(isCoupleSettle).sort((a,b)=>b.date.localeCompare(a.date));
    const nShared=state.transactions.filter(t=>t.type!=="transfer"&&t.date<=todayISO()&&Math.abs(txDebt(t))>=0.005).length;
    const last=settlesAll[0]?`ultimo rimborso il ${settlesAll[0].date.split("-").reverse().join("/")}`:"nessun rimborso finora";
    const ex=document.getElementById("coupleExplain");
    if(ex) ex.textContent=o.even?`Nessuno deve niente · ${last}`:`Somma di ${nShared} ${nShared===1?"spesa divisa":"spese divise"} e dei rimborsi · ${last}`;
    const sb=document.getElementById("settleBtn");
    if(sb){ const me=myPerson();
      sb.textContent=o.even?"🤝 Registra un rimborso":me===o.creditor?`🤝 ${personName(o.debtor)} mi ha ridato i soldi`:me===o.debtor?`🤝 Ho ridato i soldi a ${personName(o.creditor)}`:`🤝 ${personName(o.debtor)} ha ridato i soldi`; } }
  // v1.49.0 — avviso quando il debito supera la soglia scelta
  { const T=Number(state.couple.settleAlert)||0, msg=document.getElementById("settleAlertMsg"), btn=document.getElementById("settleAlertBtn");
    const eur=v=>fmt(v).replace(/,00(?=\s?€)/,"");
    if(btn) btn.textContent=T?`🔔 Avviso oltre ${eur(T)}`:"🔕 Avviso rimborso spento";
    if(msg){ const over=T>0&&Math.abs(bal)>=T; msg.hidden=!over; if(over) msg.textContent=`⚠️ Superata la soglia di ${eur(T)}: è ora di un rimborso`; } }

  const st=coupleMonthStats(null,null);
  const show=v=>balancesHidden?"••••":fmt(v);
  document.getElementById("couplePaidALabel").textContent=personName("a");
  document.getElementById("couplePaidBLabel").textContent=personName("b");
  document.getElementById("couplePaidA").textContent=show(st.paid.a);
  document.getElementById("couplePaidB").textContent=show(st.paid.b);
  document.getElementById("couplePaidJoint").textContent=show(st.paid.joint);
  document.getElementById("coupleSharesTitle").textContent="Quote di ciascuno";
  const max=Math.max(st.paid.a,st.paid.b,st.quota.a,st.quota.b,1);
  const bar=(label,v,color,soft)=>`<div class="cs-row"><div class="cs-lbl"><span>${escapeHtml(label)}</span><strong>${show(v)}</strong></div><div class="cs-bar"><i style="width:${(v/max*100).toFixed(1)}%;background:${soft?`color-mix(in srgb,${color} 40%,transparent)`:color}"></i></div></div>`;
  document.getElementById("coupleShares").innerHTML = (st.paid.a+st.paid.b)>0
    ? bar(`Quota di ${personName("a")}`,st.quota.a,personColor("a"))+bar(`Pagato da ${personName("a")}`,st.paid.a,personColor("a"),true)
      +bar(`Quota di ${personName("b")}`,st.quota.b,personColor("b"))+bar(`Pagato da ${personName("b")}`,st.paid.b,personColor("b"),true)
      +`<p class="field-hint cs-note">Spese personali, senza la cassa comune.</p>`
    : `<p class="empty-hint">Nessuna spesa pagata da uno dei due.</p>`;
  { const s=(id,t)=>{ const e=document.getElementById(id); if(e) e.textContent=t; };
    s("accGruppiSum",oweInfo(bal).text);
    s("accSempreSum",`${personName("a")} ${show(st.paid.a)} · ${personName("b")} ${show(st.paid.b)} · Comune ${show(st.paid.joint)}`); }
  renderCoupleWhy();
  renderCoupleGroups();
  renderFixedExpenses();
  renderCoupleLists();
  if(groupDetailRefresh) groupDetailRefresh();
  if(listDetailRefresh) listDetailRefresh();
}
/* ---------------- Liste della spesa / cose da comprare ---------------- */
/* v1.20.0 — Anello di avanzamento con il numero di cose da comprare (al posto del riquadro giallo). */
function listRingHtml(todo,total){
  const pct=total?Math.round((total-todo)/total*100):0, r=15, c=2*Math.PI*r, off=c*(1-pct/100);
  return `<span class="lr-ring${todo?"":" zero"}" aria-hidden="true"><svg viewBox="0 0 36 36"><circle class="lr-bg" cx="18" cy="18" r="${r}"/><circle class="lr-fg" cx="18" cy="18" r="${r}" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}"/></svg><b>${todo?todo:"✓"}</b></span>`;
}
/* v1.48.0 — Home: tutte le liste in griglia (niente più scorrimento di lato), con il tipo:
   "da comprare" per spesa e classiche, "da fare" e "in ritardo" per le to-do. */
function listKind(l){ return l&&LIST_KINDS[l.kind]?l.kind:(l&&l.restockOnExit?"shopping":"list"); }
function isTodoList(l){ return listKind(l)==="todo"; }
function listOpenWord(l,n){ return isTodoList(l)?`${n} da fare`:`${n} da comprare`; }
function isoPlusDays(iso,n){ const d=new Date(iso+"T12:00:00"); d.setDate(d.getDate()+n); return `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`; }
/* Scadenza di una cosa da fare: etichetta breve, colore e gruppo (in ritardo, oggi, domani…). */
function dueInfo(iso){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(String(iso||""))) return null;
  const n=daysBetweenISO(todayISO(),iso), d=new Date(iso+"T12:00:00");
  const day=`${d.getDate()} ${MESI_BREVI[d.getMonth()].toLowerCase()}`;
  const wd=["domenica","lunedì","martedì","mercoledì","giovedì","venerdì","sabato"][d.getDay()];
  if(n<0) return {bucket:"late",cls:"late",icon:"⚠️",label:n===-1?"da ieri":`da ${-n} giorni`,full:`Scaduta il ${day}`};
  if(n===0) return {bucket:"today",cls:"today",icon:"📌",label:"oggi",full:"Oggi"};
  if(n===1) return {bucket:"tomorrow",cls:"soon",icon:"📅",label:"domani",full:"Domani"};
  if(n<=6) return {bucket:"week",cls:"soon",icon:"📅",label:wd,full:`${wd.charAt(0).toUpperCase()+wd.slice(1)} ${day}`};
  return {bucket:"later",cls:"later",icon:"📅",label:day,full:`${wd.charAt(0).toUpperCase()+wd.slice(1)} ${day}`};
}
function whoOptions(cur){
  return [["both","Tutti e due","👫",""],["a",personName("a"),"●",personColor("a")],["b",personName("b"),"●",personColor("b")]].map(([k,l,em,c])=>({key:k,label:l,emoji:em,color:c?safeColor(c):"",active:k===cur}));
}
/* Menu "Scadenza": scorciatoie + calendario del telefono. */
function openDuePick(anchor,cur,onPick){
  const t=todayISO(), dow=new Date(t+"T12:00:00").getDay();
  const toSat=((6-dow)+7)%7||7, toMon=((1-dow)+7)%7||7;
  const opts=[["none","Nessuna scadenza","—",""],[t,"Oggi","📌",""],[isoPlusDays(t,1),"Domani","📅",""],[isoPlusDays(t,toSat),"Sabato","📅",dueInfo(isoPlusDays(t,toSat)).full],[isoPlusDays(t,toMon),"Lunedì","📅",dueInfo(isoPlusDays(t,toMon)).full],[isoPlusDays(t,7),"Tra una settimana","📅",dueInfo(isoPlusDays(t,7)).full],["pick","Scegli una data…","🗓️",""]];
  openPick(anchor,"Scadenza",opts.map(([k,l,em,sub])=>({key:k,label:l,emoji:em,sub,active:(k==="none"&&!cur)||k===cur})),k=>{
    if(k==="none") onPick("");
    else if(k==="pick") pickDateNative(cur,onPick);
    else onPick(k);
  });
}
function pickDateNative(cur,onPick){
  const inp=document.createElement("input"); inp.type="date"; inp.value=cur||todayISO(); inp.className="nd-date-ghost"; inp.setAttribute("aria-label","Scegli la data");
  document.body.appendChild(inp);
  let done=false; const finish=()=>{ if(done) return; done=true; if(/^\d{4}-\d{2}-\d{2}$/.test(inp.value)) onPick(inp.value); setTimeout(()=>inp.remove(),50); };
  inp.addEventListener("change",finish); inp.addEventListener("blur",()=>setTimeout(()=>{ if(!done){ done=true; inp.remove(); } },400));
  try{ if(inp.showPicker) inp.showPicker(); else { inp.focus(); inp.click(); } }catch(e){ inp.focus(); inp.click(); }
}
function logTodoDone(list,it,at){
  if(!Array.isArray(list.doneLog)) list.doneLog=[];
  const e={id:uid(),itemId:it.id,text:String(it.text||"").slice(0,120),at,by:myPerson()||""};
  list.doneLog.push(e); if(list.doneLog.length>LOG_MAX) list.doneLog.splice(0,list.doneLog.length-LOG_MAX);
  return e;
}
function stepRepeat(iso,rep){ return rep==="monthly"?stepDateISO(iso,"monthly"):isoPlusDays(iso,rep==="daily"?1:rep==="biweekly"?14:7); }
/* Prossima scadenza di una cosa che si ripete: dalla scadenza attuale in avanti, sempre dopo oggi. */
function nextRepeatDue(it){ const t=todayISO(); let n=stepRepeat(it.due||t,it.repeat), g=0; while(n<=t&&g++<500) n=stepRepeat(n,it.repeat); return n; }
function repeatOptions(cur){ return [["none","Mai","—"],...Object.entries(REPEATS).map(([k,l])=>[k,l,"🔁"])].map(([k,l,em])=>({key:k,label:l,emoji:em,active:(k==="none"&&!cur)||k===cur})); }
function listCounts(l){
  const open=l.items.filter(i=>!i.done), td=isTodoList(l), t=todayISO();
  return {open:open.length,done:l.items.length-open.length,total:l.items.length,
    late:td?open.filter(i=>i.due&&i.due<t).length:0,today:td?open.filter(i=>i.due===t).length:0,
    due:td?0:smartSuggestions(l).filter(x=>x.isDue).length};
}
function listSubline(l,c,{long=false}={}){
  const td=isTodoList(l), parts=[c.open?listOpenWord(l,c.open):(td?"Tutto fatto":"Tutto preso")];
  if(c.late) parts.push(`⚠️ ${c.late} in ritardo`); else if(c.today) parts.push(`📌 ${c.today} per oggi`);
  if(c.due) parts.push(`⏰ ${c.due}`);
  if(long&&c.done) parts.push(td?`${c.done} ${c.done===1?"fatta":"fatte"}`:`${c.done} ${c.done===1?"acquistato":"acquistati"}`);
  return parts.join(" · ");
}
function renderHomeLists(){
  const box=document.getElementById("homeLists");
  if(!box) return;
  box.hidden=!state.lists.length;
  if(!state.lists.length){ box.innerHTML=""; return; }
  const open=pred=>state.lists.filter(pred).reduce((n,l)=>n+l.items.filter(i=>!i.done).length,0);
  const buy=open(l=>!isTodoList(l)), todo=open(isTodoList);
  const sum=[buy?`${buy} da comprare`:"",todo?`${todo} da fare`:""].filter(Boolean).join(" · ")||"tutto a posto";
  box.innerHTML=`<div class="hl-head"><span class="hl-title"><span class="hl-title-ic" aria-hidden="true">📋</span>Liste</span><span class="hl-sum">${escapeHtml(sum)}</span><button type="button" class="hl-all" aria-label="Apri tutte le liste">Tutte ›</button></div><div class="hl-row hl-grid"></div>`;
  const row=box.querySelector(".hl-row");
  state.lists.forEach(l=>{
    const c=listCounts(l), sub=listSubline(l,c);
    const b=document.createElement("div"); b.setAttribute("role","button"); b.tabIndex=0;
    b.className="hl-item"+(c.open?"":" empty")+(c.late?" late":"")+(isTodoList(l)?" is-todo":"");
    b.innerHTML=`<span class="hl-em" aria-hidden="true">${emojiIconHtml(l.emoji)}</span><span class="hl-txt"><b>${escapeHtml(l.name)}</b><small>${escapeHtml(sub)}</small></span>${listRingHtml(c.open,c.total)}`;
    b.setAttribute("aria-label",`Lista ${l.name}: ${sub}`);
    b.addEventListener("click",()=>{ if(b._skipClick) return; openListDetail(l.id); });
    bindListCardMenu(b,l);
    b.addEventListener("keydown",e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); openListDetail(l.id); } });
    row.appendChild(b);
  });
  box.querySelector(".hl-all").addEventListener("click",()=>switchView("liste",{animate:true}));
}
function renderCoupleLists(){
  renderHomeLists();
  const box=document.getElementById("coupleLists");
  if(!box) return;
  box.innerHTML="";
  if(!state.lists.length){ box.innerHTML=`<p class="empty-hint">Nessuna lista.</p>`; return; }
  state.lists.forEach(l=>{
    const c=listCounts(l), k=listKind(l), info=LIST_KINDS[k], g=groupsById()[l.groupId];
    const card=document.createElement("div");
    /* 1.58.0 — riquadri delle liste con più impatto: colore del tipo, nome grande, numero grande a destra */
    card.className="lv3-card lk3-"+k+(c.open?"":" empty")+(c.late?" late":""); card.setAttribute("role","button"); card.tabIndex=0;
    const big=c.open?String(c.open):"✓", lbl=c.late?`⚠️ ${c.late} in ritardo`:c.open?(k==="todo"?"da fare":"da comprare"):(k==="todo"?"tutto fatto":"tutto preso");
    const sub=[c.today&&!c.late?`📌 ${c.today} per oggi`:"",g&&k!=="todo"?`${g.emoji} ${g.name}`:"",c.done?(k==="todo"?`${c.done} ${c.done===1?"fatta":"fatte"}`:`${c.done} ${c.done===1?"preso":"presi"}`):""].filter(Boolean).join(" · ");
    card.innerHTML=`<span class="lv3-em" aria-hidden="true">${emojiIconHtml(l.emoji)}</span><span class="lv3-txt"><b class="lv3-name">${escapeHtml(l.name)}</b><span class="lv3-meta"><i class="lv3-kind">${info.emoji} ${escapeHtml(info.label)}</i>${sub?`<span class="lv3-sub">${escapeHtml(sub)}</span>`:""}</span></span><span class="lv3-num"><b>${big}</b><small>${escapeHtml(lbl)}</small></span>`;
    card.setAttribute("aria-label",`${l.name} (${info.label}): ${listSubline(l,c)}`);
    card.addEventListener("click",()=>{ if(card._skipClick) return; openListDetail(l.id); });
    bindListCardMenu(card,l);
    card.addEventListener("keydown",e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); openListDetail(l.id); } });
    box.appendChild(card);
  });
  if(state.lists.every(l=>!l.items.some(i=>!i.done))){
    const hint=document.createElement("p"); hint.className="lists-empty-hint";
    hint.innerHTML="<b>Tutto a posto</b>";
    box.appendChild(hint);
  }
  /* 1.57.0 — resoconti in fondo alla pagina (dopo Dieta e ricette), chiusi */
  const extra=document.getElementById("listsExtra")||box;
  renderListsMonth(extra);
  renderTodoWeek();
}
/* 1.57.0 — riquadro che si apre e chiude con la freccia (chiuso di base, si ricorda sul telefono) */
function lmFold(el,key){
  if(!el||el.hidden) return;
  let st={}; try{ st=JSON.parse(localStorage.getItem("noidue_lm_open")||"{}")||{}; }catch(e){}
  const head=el.querySelector(".lm-head"); if(!head) return;
  el.classList.add("lm-fold"); el.classList.toggle("open",!!st[key]);
  if(!head.querySelector(".lm-chev")){ const b=document.createElement("span"); b.className="lm-chev"; b.setAttribute("aria-hidden","true"); b.innerHTML='<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>'; head.appendChild(b); }
  head.setAttribute("role","button"); head.tabIndex=0; head.setAttribute("aria-expanded",String(!!st[key]));
  head.onclick=()=>{ const on=!el.classList.contains("open"); el.classList.toggle("open",on); head.setAttribute("aria-expanded",String(on));
    let s={}; try{ s=JSON.parse(localStorage.getItem("noidue_lm_open")||"{}")||{}; }catch(e){} if(on) s[key]=1; else delete s[key]; try{ localStorage.setItem("noidue_lm_open",JSON.stringify(s)); }catch(e){} };
  head.onkeydown=e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); head.onclick(); } };
}
/* v1.49.0 — Ultimi 7 giorni: chi ha fatto cosa nelle liste To-do. */
function renderTodoWeek(){
  const after=document.getElementById("listsMonth")||document.getElementById("coupleLists"); if(!after) return;
  let el=document.getElementById("todoWeek");
  if(!el){ el=document.createElement("section"); el.id="todoWeek"; el.className="lm-card tw-card"; after.after(el); }
  const since=new Date(Date.now()-7*86400000).toISOString();
  const all=state.lists.filter(isTodoList).flatMap(l=>(l.doneLog||[]).filter(e=>String(e.at)>=since));
  if(!all.length){ el.hidden=true; el.innerHTML=""; return; }
  el.hidden=false;
  const per={a:0,b:0}; all.forEach(e=>{ if(e.by==="a"||e.by==="b") per[e.by]++; });
  const tot=all.length, bar=["a","b"].filter(k=>per[k]>0).map(k=>`<i style="width:${Math.round(per[k]/tot*100)}%;background:${safeColor(personColor(k))}"></i>`).join("");
  const last=all.slice().sort((x,y)=>String(y.at).localeCompare(String(x.at))).slice(0,6);
  el.innerHTML=`<div class="lm-head"><b>✅ Ultimi 7 giorni: cose fatte</b><small>${tot} ${tot===1?"fatta":"fatte"}</small></div>
    <div class="lm-bar" aria-hidden="true">${bar}</div>
    <div class="lm-people">${["a","b"].map(k=>`<span><i style="background:${safeColor(personColor(k))}"></i>${escapeHtml(personName(k))} <b>${per[k]||0}</b></span>`).join("")}</div>
    <div class="lm-top">${last.map(e=>`<span class="lm-chip">${escapeHtml(e.text)}</span>`).join("")}</div>`;
  lmFold(el,"week");
}
/* v1.50.0 — L'ora degli acquisti è salvata in UTC: il mese si calcola con l'ora del telefono
   (prima gli acquisti tra mezzanotte e l'una del giorno 1 finivano nel mese precedente). */
function localMonthKey(at){ const d=new Date(at); return isNaN(d)?String(at||"").slice(0,7):`${d.getFullYear()}-${pad2(d.getMonth()+1)}`; }
/* v1.51.0 — F10: storico lungo degli acquisti. Quando una lista supera i 1500 acquisti, invece di buttare i più vecchi
   si mettono da parte i mesi interi più vecchi come riassunto: per ogni prodotto quante volte in quel mese.
   Il riassunto sta in cima ai dati (purchaseArchive: {idLista: {before:"AAAA-MM", p:{prodotto:{t:testo, m:{"AAAA-MM":n}}}}}),
   perché i telefoni 1.49/1.50 tengono i campi sconosciuti in cima ai dati ma non quelli dentro le liste.
   "before" = primo mese NON riassunto: gli acquisti dei mesi prima sono già contati e non si contano una seconda volta,
   anche se l'altro telefono li rimanda con la sincronizzazione. Si tengono 24 mesi. */
const ARCHIVE_MONTHS=24;
function monthAdd(ym,n){ const [y,m]=ym.split("-").map(Number), d=new Date(y,m-1+n,1); return `${d.getFullYear()}-${pad2(d.getMonth()+1)}`; }
function cleanArchive(a){
  const out={}; if(!a||typeof a!=="object"||Array.isArray(a)) return out;
  Object.entries(a).slice(0,60).forEach(([lid,v])=>{
    if(!v||typeof v!=="object"||!/^\d{4}-\d{2}$/.test(String(v.before||""))) return;
    const min=monthAdd(v.before,-ARCHIVE_MONTHS), p={};
    Object.entries(v.p&&typeof v.p==="object"?v.p:{}).slice(0,600).forEach(([k,e])=>{
      if(!k||!e||typeof e!=="object") return; const m={};
      Object.entries(e.m&&typeof e.m==="object"?e.m:{}).forEach(([ym,n])=>{ n=Math.round(Number(n)||0); if(/^\d{4}-\d{2}$/.test(ym)&&ym<v.before&&ym>=min&&n>0) m[ym]=Math.min(n,9999); });
      if(Object.keys(m).length) p[String(k).slice(0,120)]={t:String(e.t||k).slice(0,120),m};
    });
    out[String(lid).slice(0,120)]={before:v.before,p};
  });
  return out;
}
function mergeArchive(a,b){
  a=cleanArchive(a); b=cleanArchive(b); const out={};
  new Set([...Object.keys(a),...Object.keys(b)]).forEach(lid=>{
    const x=a[lid], y=b[lid]; if(!x||!y){ out[lid]=x||y; return; }
    const before=x.before>y.before?x.before:y.before, p={};
    [x,y].forEach(v=>Object.entries(v.p).forEach(([k,e])=>{ const o=p[k]||(p[k]={t:e.t,m:{}}); Object.entries(e.m).forEach(([ym,n])=>{ if(n>(o.m[ym]||0)) o.m[ym]=n; }); }));
    out[lid]={before,p};
  });
  return out;
}
function foldPurchases(s,l){
  if(!s||!l||!Array.isArray(l.purchases)) return;
  const A=s.purchaseArchive&&typeof s.purchaseArchive==="object"?s.purchaseArchive:null, a0=A&&A[l.id];
  if(a0&&a0.before) l.purchases=l.purchases.filter(p=>localMonthKey(p.at)>=a0.before); // già contati nel riassunto
  if(l.purchases.length<=LOG_MAX) return;
  l.purchases.sort((x,y)=>String(x.at).localeCompare(String(y.at)));
  if(!s.purchaseArchive||typeof s.purchaseArchive!=="object"||Array.isArray(s.purchaseArchive)) s.purchaseArchive={};
  const a=s.purchaseArchive[l.id]||(s.purchaseArchive[l.id]={before:"",p:{}});
  while(l.purchases.length>LOG_MAX){
    const m=localMonthKey(l.purchases[0].at), moving=l.purchases.filter(p=>localMonthKey(p.at)===m);
    if(moving.length>=l.purchases.length){ l.purchases=l.purchases.slice(-LOG_MAX); break; } // un mese solo con più di 1500 acquisti: come prima
    moving.forEach(p=>{ const k=historyKey(p.text); if(!k) return; const e=a.p[k]||(a.p[k]={t:p.text,m:{}}); e.m[m]=(e.m[m]||0)+1; });
    a.before=monthAdd(m,1);
    l.purchases=l.purchases.filter(p=>localMonthKey(p.at)>=a.before);
  }
  s.purchaseArchive=cleanArchive(s.purchaseArchive);
}
/* Quante volte è stato preso un prodotto, mese per mese (acquisti + riassunto), negli ultimi n mesi. */
function productMonths(key,n=12){
  const now=new Date(), from=monthAdd(`${now.getFullYear()}-${pad2(now.getMonth()+1)}`,-(n-1)), out={};
  state.lists.filter(l=>!isTodoList(l)).forEach(l=>{
    (l.purchases||[]).forEach(p=>{ if(historyKey(p.text)!==key) return; const ym=localMonthKey(p.at); if(ym>=from) out[ym]=(out[ym]||0)+1; });
    const e=state.purchaseArchive?.[l.id]?.p?.[key]; if(e) Object.entries(e.m||{}).forEach(([ym,c])=>{ if(ym>=from) out[ym]=(out[ym]||0)+c; });
  });
  return {from,months:out};
}
/* v1.21.0 — Resoconto del mese: chi ha preso cosa (dagli acquisti segnati nelle liste). */
function renderListsMonth(after){
  let el=document.getElementById("listsMonth");
  if(!el){ el=document.createElement("section"); el.id="listsMonth"; el.className="lm-card"; if(after.id==="listsExtra") after.prepend(el); else after.after(el); }
  const now=new Date(), key=`${now.getFullYear()}-${pad2(now.getMonth()+1)}`;
  const all=state.lists.filter(l=>!isTodoList(l)).flatMap(l=>(l.purchases||[]).filter(p=>localMonthKey(p.at)===key).map(p=>({...p,list:l})));
  if(!all.length){ el.hidden=true; return; }
  el.hidden=false;
  const per={a:0,b:0,"":0}; all.forEach(p=>{ per[p.by||""]=(per[p.by||""]||0)+1; });
  const byText=new Map(); all.forEach(p=>{ const k=historyKey(p.text); const v=byText.get(k)||{text:p.text,n:0,by:{a:0,b:0}}; v.n+=1; if(p.by) v.by[p.by]++; byText.set(k,v); });
  const top=[...byText.values()].sort((x,y)=>y.n-x.n).slice(0,6);
  const total=all.length;
  const bar=["a","b"].filter(k=>per[k]>0).map(k=>`<i style="width:${Math.round(per[k]/total*100)}%;background:${safeColor(personColor(k))}"></i>`).join("");
  el.innerHTML=`<div class="lm-head"><b>🛒 ${MESI[now.getMonth()]}: chi ha preso cosa</b><small>${total} ${total===1?"prodotto preso":"prodotti presi"}</small></div>
    <div class="lm-bar" aria-hidden="true">${bar}</div>
    <div class="lm-people">${["a","b"].map(k=>`<span><i style="background:${safeColor(personColor(k))}"></i>${escapeHtml(personName(k))} <b>${per[k]||0}</b></span>`).join("")}</div>
    <div class="lm-top">${top.map(t=>`<button type="button" class="lm-chip" data-lm-key="${escapeHtml(historyKey(t.text))}">${escapeHtml(t.text)}${t.n>1?` <b>×${t.n}</b>`:""}</button>`).join("")}<button type="button" class="lm-chip lm-all" data-lm-all>Tutti ›</button></div>`;
  // v1.29.0 — tocchi un prodotto: chi l'ha preso, quando e da quale lista, con 🗑 per eliminarlo.
  el.querySelectorAll("[data-lm-key]").forEach(b=>b.addEventListener("click",()=>openPurchaseProduct(b.dataset.lmKey)));
  el.querySelector("[data-lm-all]")?.addEventListener("click",()=>openPurchasesMonth());
  lmFold(el,"month");
}
/* ---------- v1.29.0 — Dettaglio "chi ha preso cosa" con eliminazione ---------- */
function monthPurchases(){
  const now=new Date(), key=`${now.getFullYear()}-${pad2(now.getMonth()+1)}`;
  return state.lists.filter(l=>!isTodoList(l)).flatMap(l=>(l.purchases||[]).filter(p=>localMonthKey(p.at)===key).map(p=>({p,list:l})));
}
function deletePurchases(entries){
  if(!entries.length) return;
  const backup=entries.map(e=>({listId:e.list.id,p:{...e.p}}));
  entries.forEach(({p,list})=>{
    list.purchases=(list.purchases||[]).filter(x=>x.id!==p.id);
    const h=list.history&&list.history[historyKey(p.text)];
    if(h){ h.count=(h.count||1)-1; if(h.count<=0) delete list.history[historyKey(p.text)]; }
  });
  markDeleted(...entries.map(e=>e.p.id));
  persist(); renderAll();
  showActionToast(entries.length===1?`🗑 “${entries[0].p.text}” tolto dagli acquisti`:`🗑 ${entries.length} acquisti eliminati`,"Annulla",()=>{
    backup.forEach(({listId,p})=>{ const l=state.lists.find(x=>x.id===listId); if(!l) return;
      unmarkDeleted(p.id);
      if(!Array.isArray(l.purchases)) l.purchases=[]; l.purchases.push(p); l.purchases.sort((a,b)=>String(a.at).localeCompare(String(b.at)));
      if(!l.history) l.history={}; const k=historyKey(p.text); const h=l.history[k]||{text:p.text,count:0,last:"",aisle:p.aisle||"",dates:[],qty:p.qty||1}; h.count+=1; l.history[k]=h; });
    persist(); renderAll();
  });
}
function purchaseOverlay(title,sub,bodyHtml,onBind){
  document.getElementById("movementActionOverlay")?.remove();
  const overlay=document.createElement("div");
  overlay.id="movementActionOverlay"; overlay.className="movement-action-overlay";
  overlay.innerHTML=`<div class="movement-action-menu pu-menu" role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}">
    <div class="movement-action-handle" aria-hidden="true"></div>
    <p class="movement-action-title">${escapeHtml(title)}</p>${sub?`<p class="pu-sub">${escapeHtml(sub)}</p>`:""}
    <div class="pu-body">${bodyHtml}</div>
    <button type="button" class="movement-action-cancel">Chiudi</button></div>`;
  const close=()=>overlay.remove();
  overlay.querySelector(".movement-action-cancel").addEventListener("click",close);
  overlay.addEventListener("click",e=>{ if(e.target===overlay) close(); });
  document.body.appendChild(overlay);
  bindOverlaySwipeDismiss(overlay);
  requestAnimationFrame(()=>overlay.classList.add("show"));
  if(onBind) onBind(overlay,close);
  return overlay;
}
function openPurchaseProduct(key){
  const rows=monthPurchases().filter(e=>historyKey(e.p.text)===key).sort((a,b)=>String(b.p.at).localeCompare(String(a.p.at)));
  if(!rows.length) return;
  const name=rows[0].p.text, a=aisleInfo(rows[0].p.aisle||guessAisle(name));
  const now=new Date();
  const body=rows.map((e,i)=>`<div class="pu-row" style="--ac:${aisleColor(a.key)}">
      <span class="pu-dot" style="background:${safeColor(e.p.by?personColor(e.p.by):"#8a9490")}"></span>
      <span class="pu-tx"><b>${escapeHtml(whenLabel(e.p.at))}</b><small>${e.p.by?escapeHtml(personName(e.p.by)):"—"} · ${escapeHtml(e.list.emoji||"🛒")} ${escapeHtml(e.list.name)}${e.p.qty>1?` · ${e.p.qty}×`:""}</small></span>
      <button type="button" class="pu-del" data-i="${i}" aria-label="Elimina questo acquisto">🗑</button></div>`).join("")
    +(rows.length>1?`<button type="button" class="pu-del-all">🗑 Elimina tutti (${rows.length})</button>`:"");
  const year=productYearHtml(key); // v1.51.0 — F10: gli ultimi 12 mesi
  purchaseOverlay(`${a.emoji} ${name}`,`${rows.length} ${rows.length===1?"volta":"volte"} a ${MESI[now.getMonth()].toLowerCase()}`,year+body,(ov,close)=>{
    ov.querySelectorAll(".pu-del").forEach(b=>b.addEventListener("click",()=>{ close(); deletePurchases([rows[Number(b.dataset.i)]]); }));
    ov.querySelector(".pu-del-all")?.addEventListener("click",async()=>{ close(); if(await askConfirm(`Eliminare tutti i ${rows.length} acquisti di “${name}” di questo mese?`,{ok:"Elimina",danger:true})) deletePurchases(rows); });
  });
}
/* v1.51.0 — F10: "negli ultimi 12 mesi" nel dettaglio di un prodotto: una barretta per mese e ogni quanto lo prendete. */
function productYearHtml(key){
  const {from,months}=productMonths(key,12), keys=Array.from({length:12},(_,i)=>monthAdd(from,i));
  const tot=keys.reduce((s,k)=>s+(months[k]||0),0); if(tot<2) return "";
  const first=keys.find(k=>months[k]>0), days=Math.max(1,daysBetweenISO(first+"-01",todayISO())+1), every=Math.max(1,Math.round(days/tot));
  const max=Math.max(...keys.map(k=>months[k]||0),1), MS=["g","f","m","a","m","g","l","a","s","o","n","d"];
  return `<div class="pu-year" aria-label="Negli ultimi 12 mesi: ${tot} volte"><p><b>Ultimi 12 mesi: ${tot} volte</b> · in media ogni ~${every} ${every===1?"giorno":"giorni"}</p>`
    +`<div class="pu-year-bars" aria-hidden="true">${keys.map(k=>`<span title="${k}: ${months[k]||0}"><i style="height:${Math.round((months[k]||0)/max*100)}%"></i><small>${MS[Number(k.slice(5,7))-1]}</small></span>`).join("")}</div></div>`;
}
function openPurchasesMonth(){
  const map=new Map();
  monthPurchases().forEach(e=>{ const k=historyKey(e.p.text); const v=map.get(k)||{k,text:e.p.text,aisle:e.p.aisle||guessAisle(e.p.text),n:0,by:{a:0,b:0}}; v.n++; if(e.p.by) v.by[e.p.by]=(v.by[e.p.by]||0)+1; map.set(k,v); });
  const items=[...map.values()].sort((x,y)=>y.n-x.n||x.text.localeCompare(y.text,"it"));
  const now=new Date();
  const body=items.map(v=>{ const a=aisleInfo(v.aisle);
    return `<button type="button" class="pu-prod" data-k="${escapeHtml(v.k)}" style="--ac:${aisleColor(a.key)}"><span class="pu-em">${a.emoji}</span><span class="pu-tx"><b>${escapeHtml(v.text)}</b><small>${["a","b"].filter(k=>v.by[k]).map(k=>`${escapeHtml(personName(k))} ${v.by[k]}`).join(" · ")||"—"}</small></span><span class="pu-n">×${v.n}</span><span class="chev">›</span></button>`; }).join("")||`<p class="pu-sub">Nessun acquisto questo mese.</p>`;
  purchaseOverlay(`🛒 ${MESI[now.getMonth()]}: chi ha preso cosa`,"Tocca un prodotto per vedere chi l’ha preso ed eliminarlo",body,(ov,close)=>{
    ov.querySelectorAll(".pu-prod").forEach(b=>b.addEventListener("click",()=>{ close(); openPurchaseProduct(b.dataset.k); }));
  });
}
/* v1.29.0 — Un colore per reparto: le schede dei prodotti si riconoscono a colpo d'occhio. */
const AISLE_COLORS={frutta:"#4CAF6A",pane:"#D2A04C",latte:"#E3C04A",carne:"#D9625B",dispensa:"#C9853D",surgelati:"#4FB3D9",bevande:"#3D8FD9",casa:"#8E7CC3",igiene:"#D47AB5",animali:"#A57B5A",bimbi:"#EE97B2",salute:"#3FB38E",casalinghi:"#9A8F80",biancheria:"#7C8FD1",elettro:"#6B88A8",abbigliamento:"#C46FA0",cartoleria:"#E0A030",fresco:"#E8784A",colazione:"#A0673F",snack:"#E9A81F",tabacchi:"#6F7470","fai-da-te":"#7E9B5B","tempo-libero":"#D46A8C",altro:"#8A9490"};
function aisleColor(key){ return AISLE_COLORS[key]||AISLE_COLORS.altro; }
var listDetailRefresh=null;
function listCategoryFor(l){
  const exp=state.categories.filter(c=>c.kind==="expense");
  const byName=n=>exp.find(c=>c.name.toLowerCase()===n);
  return (byName(l.name.toLowerCase()) || (/casa/i.test(l.name)&&byName("casa")) || (/spes|super|aliment/i.test(l.name)&&byName("spesa")) || (/farmac/i.test(l.name)&&byName("farmacia")) || null)?.id || null;
}
/* ---------------- Noi Due 1.7.0 — Liste: quantità, reparti, comprati spesso, gesti, per chi, lista base ---------------- */
const AISLES=[
  /* v1.23.0 — Reparti: [chiave, emoji, nome, parole]. La scelta non è più "vince il primo
     reparto dell'elenco" ma "vince la parola più lunga trovata nel testo": così
     "lavastoviglie" va fra gli elettrodomestici e "detersivo lavastoviglie" fra la pulizia.
     Il testo viene prima ripulito (minuscole, accenti, quantità), quindi qui si scrive
     tutto senza accenti. */
  ["frutta","🥦","Frutta e verdura",String.raw`mel[ae]\b|banan\w*|aranc\w*|mandarin\w*|clementin\w*|limon\w*|per[ae]\b|frutta|frutti di bosco|kiwi|uva\b|fragol\w*|insalat\w*|lattug\w*|songino|valeriana|pomodor\w*|pomodorin\w*|zucchin\w*|zucca|carot\w*|patat[ae]\b|patate\b|cipoll\w*|scalogno|aglio|peperon\w*|melanzan\w*|verdur\w*|ortaggi|spinac\w*|bietol\w*|broccol\w*|cavol\w*|verza|cime di rapa|fungh\w*|champignon|basilic\w*|prezzemol\w*|rosmarino|salvia|avocado|finocch\w*|sedano|rucola|radicchio|ananas|pesche\b|albicocc\w*|susine|prugne|cocomer\w*|anguria|melone|mirtill\w*|lampon\w*|more\b|ciliegi\w*|fichi|cachi|castagne|datteri|mango|papaya|lime\b|pompelmo|germogli|asparagi|piselli freschi|fave|carciof\w*|cetriol\w*|ravanelli|porri|zenzero|peperoncin\w*`],
  ["pane","🥖","Pane e forno",String.raw`pane\b|pane integrale|pancarre|pan ?carre|panin\w*|michette|rosette|baguette|focacc\w*|grissin\w*|piadin\w*|tortillas|cornett\w*|brioche|croissant|fette biscottate|tramezzin\w*|pizza bianca|pizza margherita|schiacciata|crostini|taralli|pan di spagna|pandoro|panettone|colomba`],
  ["latte","🧀","Latticini e uova",String.raw`latte\b|latte intero|latte scremato|latte di (soia|avena|mandorla|riso|cocco)|bevanda (di|alla) (soia|avena|mandorla)|yogurt\w*|yoghurt|burro|margarina|formagg\w*|mozzarell\w*|fiordilatte|parmigian\w*|grana\b|padano|ricott\w*|uov[ao]\b|uova\b|panna\b|panna da cucina|stracchin\w*|crescenza|squacquerone|scamorz\w*|provola|caciotta|asiago|fontina|emmental|edamer|cheddar|philadelphia|mascarpon\w*|gorgonzol\w*|pecorin\w*|taleggio|brie|camembert|feta|burrata|kefir|skyr|mozzarelline|sottilette|latte di (avena|soia|mandorla|riso)`],
  ["carne","🥩","Carne, pesce e salumi",String.raw`pollo|petto di pollo|manzo|maiale|carne\w*|carne macinata|macinato( di (manzo|maiale|vitello|pollo|tacchino|misto))?|salsicc\w*|prosciutt\w*|crudo\b|cotto\b|salame|bresaol\w*|mortadell\w*|wurstel|tacchin\w*|pesce|salmone|merluzz\w*|platessa|orata|branzino|spigola|tonno fresco|gamber\w*|affettat\w*|speck|hamburger|svizzere|bistecc\w*|fettine|arrosto|spezzatino|vitello|cotolett\w*|polpo|calamar\w*|seppie|cozze|vongole|acciughe|alici|baccala|stocc?afisso|coniglio|agnello|anatra|lardo|pancetta|guanciale|coppa\b|porchetta|nuggets|cordon bleu`],
  /* 1.62.0 — la vecchia Dispensa era troppo grande: colazione e dolci, snack e aperitivo, gastronomia e pasta fresca
     e tabacchi hanno il loro reparto. Stanno PRIMA della Dispensa: a parità di lunghezza vince il reparto più specifico. */
  ["fresco","🥟","Gastronomia e pasta fresca",String.raw`ravioli|tortellini|tortelloni|cappelletti|agnolotti|gnocchi( di patate)?|pasta fresca|pasta ripiena|hummus|tofu|tempeh|seitan|sushi|insalata di riso|insalata russa|piatti pronti|piatto pronto|lasagne pronte|polpette|arancin\w*|supplì|suppli|pizza (fresca|al taglio)|pasta sfoglia|pasta brisee|pasta frolla|pasta per pizza|impasto per pizza|gastronomia|rosticceria|pollo arrosto|olive (verdi|nere|taggiasche)? ?(della gastronomia)|insalata pronta|zuppa pronta|vellutata|minestrone fresco|guacamole|salsa tzatziki|tzatziki`],
  ["colazione","🥐","Colazione e dolci",String.raw`caff[e]\w*|caffe macinato|caffe in grani|caffe solubile|orzo solubile|cialde|capsule|capsule nespresso|the\b|te\b|tisan\w*|camomilla|biscott\w*|cereali|muesli|granola|fiocchi d'avena|fiocchi di avena|corn ?flakes|marmellat\w*|confettura|nutella|crema spalmabile|miele|fette biscottate|merendine|wafer|budino|cioccolat\w*|cacao|caramelle|chewing ?gum|gomme da masticare|torta|crostata|plumcake|plum cake|muffin|pan di stelle|gocciole|zucchero a velo|preparato per (torta|dolci|pancake)|pancake|sciroppo d'acero`],
  ["snack","🍿","Snack e aperitivo",String.raw`snack|patatine|crackers|cracker|schiacciatine|taralli|grissini stirati|salatini|popcorn|pop corn|noci|mandorle|nocciole|pistacchi|arachidi|anacardi|uvetta|frutta secca|frutta disidratata|olive|barrett\w*|barrette proteiche|chips|tortilla chips|nachos|gallette`],
  ["tabacchi","🚬","Tabacchi",String.raw`sigarett\w*|tabacco|cartine|filtri|accendin\w*|fiammifer\w*|terea|heets|iqos|glo\b|neo\b|liquido (per |sigaretta )?(elettronica|svapo)|svapo|pod\b|pods|e-?cig`],
  ["dispensa","🥫","Pasta, riso e dispensa",String.raw`pasta\b|pepe\b|polenta|salsa di soia|sale grosso|olio extravergine|zucchero di canna|aceto balsamico|riso basmati|riso integrale|pasta integrale|spaghett\w*|penne\b|fusilli|rigatoni|farfalle|tagliatelle|lasagne|gnocchi|couscous|riso\b|risotto|orzo|farro|quinoa|farina\w*|semola|zucchero|dolcificante|sale\b|olio\b|olio di oliva|olio di semi|aceto\w*|caff[e]\w*|cialde|capsule|the\b|te\b|tisan\w*|camomilla|biscott\w*|cereali|muesli|fiocchi d'avena|avena|marmellat\w*|confettura|nutella|crema spalmabile|tonno\b|sgombro|passata|pelati|polpa di pomodoro|concentrato di pomodoro|legumi|ceci|fagioli|lenticchi\w*|piselli\b|mais\b|sugo\b|ragu|pesto|spezie|origano|curry|paprika|cannella|noce moscata|curcuma|miele|cioccolat\w*|cacao|snack|patatine|crackers|schiacciatine|lievito|bicarbonato|brodo|dado\b|maionese|ketchup|senape|salsa\w*|olive|capperi|sottaceti|sottoli|gallette|fette\b|pangrattato|pan grattato|noci|mandorle|nocciole|pistacchi|arachidi|anacardi|uvetta|frutta secca|merendine|wafer|caramelle|chewing ?gum|budino|preparato per`],
  ["surgelati","🧊","Surgelati",String.raw`surgelat\w*|gelat\w*|bastoncin\w*|frozen|ghiaccio|piselli surgelati|minestrone surgelato|pizza surgelata|sofficini|cubetti di ghiaccio`],
  ["bevande","🥤","Bevande",String.raw`acqua\b|succo di frutta|succhi di frutta|spremuta|acqua frizzante|acqua naturale|birr\w*|vino\b|vino rosso|vino bianco|succo\w*|coca ?cola|pepsi|fanta|sprite|aranciata|chinotto|gassosa|bibit\w*|spumante|prosecco|champagne|the freddo|te freddo|energy drink|red bull|sciroppo|amaro|liquore|grappa|gin\b|vodka|rum\b|whisky|tequila|aperol|campari|spritz|tonica|ginger`],
  ["casa","🧽","Casa e pulizia",String.raw`sacchi spazzatura|sacchetti spazzatura|sacchi immondizia|stuzzicadenti|profumatore( ambiente)?|deodorante per ambienti|detersiv\w*|detergente|ammorbident\w*|candeggin\w*|sgrassat\w*|sgrassatore|spugn\w*|paglietta|carta igienica|scottex|carta (da )?cucina|sacchett\w*|sacchi (della|per) (spazzatura|immondizia)|alluminio|pellicola|carta forno|lampadin\w*|pile\b|batterie\b|tovagliol\w*|piatti di carta|bicchieri di carta|posate di plastica|scopa\b|paletta|mocio|panno\b|panni\b|panno carta|panni cattura polvere|anticalcare|brillantante|sale per lavastoviglie|pastiglie (per la )?lavastoviglie|detersivo (per i |per la )?(piatti|lavatrice|lavastoviglie)|ammoniaca|alcol\b|acido citrico|aceto bianco|insetticid\w*|deodorante per ambienti|profumatore|ricarica\w* (per )?(scopa|mocio)|guanti (di|in) lattice|sacco aspirapolvere|filtri?`],
  ["igiene","🧴","Igiene e cura",String.raw`lenti a contatto|liquido per lenti|soluzione per lenti|cotton fioc|shampoo|balsamo|bagnoschiuma|docciaschiuma|sapone\w*|dentifric\w*|spazzolin\w*|deodorant\w*|rasoi\w*|schiuma da barba|assorbent\w*|salvaslip|cotton\w*|dischetti struccanti|crema\b|crema (viso|mani|corpo|solare)|struccant\w*|salviett\w*|fazzolett\w*|cerott\w*|collutorio|lamette|profumo|filo interdentale|tampon\w*|gel doccia|lacca|schiuma per capelli|tinta per capelli|pinzette|forbicine|tagliaunghie|smalto|acetone|protezione solare|doposole`],
  ["animali","🐾","Animali",String.raw`croccantini|cibo (per )?(il )?(gatt[oi]|can[ei])|umido per (gatti|cani)|sabbia per gatti|crocchett\w*|lettiera|cibo per (cane|cani|gatto|gatti)|scatolett\w*|snack per (cane|cani|gatto|gatti)|guinzaglio|collare antipulci|antipulci|osso per cani|tiragraffi|paletta per (cane|bisogni)`],
  ["bimbi","🍼","Bambini",String.raw`pannolin\w*|omogeneizzat\w*|latte in polvere|latte di crescita|biberon|ciuccio|tettarella|salviettine|pappa\b|pastina|seggiolone|passeggino|fasciatoio|scalda ?biberon|bavaglin\w*|crema cambio|pasta all'ossido|sterilizzatore`],
  ["salute","💊","Farmacia e salute",String.raw`proteine( whey| in polvere)?|whey|creatina|integrator\w*|vitamin\w*|multivitaminico|magnesio|potassio|ferro \(integratore\)|omega ?3|probiotic\w*|fermenti lattici|aspirina|tachipirina|paracetamolo|ibuprofene|oki\b|moment\b|brufen|antinfiammatori\w*|antistaminic\w*|antidolorific\w*|sciroppo per la tosse|pastiglie per la gola|spray nasale|collirio|termometro|mascherine|ffp2|siringhe|garze|bende|disinfettante|amuchina|acqua ossigenata|pomata|crema antibiotica|lassativ\w*|gastroprotettore|maalox|enterogermina|sali minerali|cuscinetti|plantari|test di gravidanza|tampone rapido`],
  ["casalinghi","🍽️","Cucina e tavola",String.raw`pentol\w*|padell\w*|tegame|casseruola|coperchio|posate\b|forchett\w*|coltell\w*|cucchia\w*|piatti\b|piatto fondo|bicchier\w*|tazz\w*|tazzine|caraff\w*|brocca|vassoio|tagliere|mestolo|schiumarola|scolapasta|colino|apribottiglie|cavatappi|apriscatole|contenitor\w*|barattol\w*|tupperware|teglia|stampo|pirofila|grattugia|frusta da cucina|matterello|guanti da forno|presine|tovaglia|tovagliette|strofinacci|canovacci|portasapone|portarotolo|set di piatti|servizio di piatti|insalatiera|zuccheriera|oliera|macinapepe|termos|borraccia|lunch box|ciotol\w*`],
  ["biancheria","🛏️","Biancheria e arredo",String.raw`lenzuol\w*|federa|federe|copripiumino|piumon\w*|trapunta|coperta|plaid|cuscin\w*|materass\w*|coprimaterasso|topper|asciugaman\w*|accappatoio da bagno|telo mare|tend\w*|tappeto|tappeti|tappetino|zerbino|tovaglia da tavola|runner|copridivano|sedia\b|sgabello|scaffale|mensola|appendiabiti|gruccia|grucce|stendibiancheria|cesto (della|per la) biancheria|specchio|cornice|quadro\b|vaso da fiori|candela|candele|portacandele|vaso\b|vasi\b|lampada da tavolo|abat ?jour|paralume`],
  ["elettro","🔌","Elettrodomestici ed elettronica",String.raw`aspirapolvere|aspira ?polvere|scopa elettrica|robot (aspira\w*|da cucina|lavapavimenti)|lavapavimenti|idropulitrice|macchin(a|etta) (da|del|per) (caff\w*|pane|cucire)|macchina caff\w*|frullator\w*|minipimer|mixer|planetaria|impastatrice|tostapane|tostiera|bollitore|microonde|friggitrice|air ?fryer|forno elettrico|fornetto|piastra elettrica|ferro da stiro|asse da stiro|ferro a vapore|phon\b|fon\b|asciugacapelli|piastra per capelli|arricciacapelli|rasoio elettrico|tagliacapelli|spazzolino elettrico|idropulsore|ventilator\w*|stufa\w*|condizionator\w*|climatizzatore|deumidificator\w*|umidificator\w*|purificator\w*|lavatrice|asciugatrice|lavastoviglie|frigorifero|frigo\b|congelator\w*|cappa\b|piano cottura|forno a incasso|televisor\w*|tv\b|smart ?tv|monitor|computer|portatile|notebook|pc\b|tablet|ipad|iphone|smartphone|telefono|cellulare|caricator\w*|caricabatterie|power ?bank|cavo\b|cavetto|adattator\w*|presa multipla|ciabatta elettrica|prolunga|cuffie|auricolari|airpods|cassa bluetooth|altoparlante|soundbar|stampante|cartucc\w*|toner|mouse|tastiera|hard disk|ssd\b|chiavetta usb|penna usb|router|modem|ripetitore wifi|telecomando|lampadina smart|faretto|striscia led|smart ?watch|bilancia pesapersone|bilancia da cucina|sveglia|proiettore|console|playstation|xbox|nintendo|fotocamera|action cam|droni?`],
  ["abbigliamento","👕","Abbigliamento e scarpe",String.raw`maglia\b|maglion\w*|maglietta|magliette|t-?shirt|canottiera|camicia|camicie|felp\w*|pantalon\w*|jeans|leggings|gonna|vestito|abito|giacca|giubbotto|cappotto|piumino da|calz[ei]\b|calzini|calze\b|collant|mutand\w*|slip\b|boxer|reggisen\w*|pigiam\w*|vestaglia|accappatoio|costume da bagno|scarp\w*|sneaker\w*|stivali|anfibi|ciabatte|infradito|sandali|mocassini|cintur\w*|cappell\w*|berretto|sciarp\w*|guant\w*|ombrello|borsa\b|borsetta|zaino|portafogl\w*|occhiali da sole|orologio da polso|bracciale|collana|orecchini`],
  ["fai-da-te","🔧","Fai da te e giardino",String.raw`vit[ei]\b|tassell\w*|chiod\w*|trapano|avvitatore|cacciavite|martello|pinz[ae]\b|chiave inglese|brugole|nastro (adesivo|isolante|biadesivo)|coll[ae]\b|attack|silicone|stucco|vernice|smalto per legno|pennell\w*|rullo\b|carta vetrata|metro\b|flessometro|livella|seghetto|sega\b|attrezzi|cassetta degli attrezzi|lucchetto|serratura|cerniera|maniglia|terriccio|concime|fertilizzante|vas[io] (da|per) (fiori|piante)|piant[ae]\b|semi\b|sementi|innaffiatoio|annaffiatoio|tubo (da|per) giardino|tosaerba|decespugliatore|cesoie|guanti da giardino|pesticid\w*|antizanzare|rete\b`],
  ["cartoleria","✏️","Cartoleria e ufficio",String.raw`quadern\w*|block ?notes|agenda|penna\b|penne (a sfera|bic|gel)|matit\w*|gomma da cancellare|temperamatite|evidenziator\w*|pennarell\w*|colori a (matita|cera|tempera)|astuccio|righello|squadra|compasso|forbici|graffett\w*|spillatrice|punti metallici|puntine|post-?it|carta (a4|da stampa|regalo)|cartoncino|buste (da lettera|imbottite)|francobolli|cartellina|raccoglitore|classificatore|etichette|scotch|plastificatrice|calcolatrice`],
  ["tempo-libero","🎁","Tempo libero e regali",String.raw`libro\b|libri\b|romanzo|rivista|giornale|fumetto|gioc[oh]\w*|giocattol\w*|puzzle|carte da gioco|gioco da tavolo|lego|pallone|palla\b|bicicletta|monopattino|casco\b|tappetino yoga|manubri|pesi\b|corda per saltare|borraccia sportiva|regal\w*|biglietto (di )?auguri|carta regalo|fiocco|candeline|palloncin\w*|addobbi|decorazioni|albero di natale|presepe|fiori\b|bouquet|mazzo di fiori|profumo regalo|buono regalo|gift card`],
];
/* Ordine di visualizzazione: prima i reparti del supermercato, poi la casa, infine il resto. */
const AISLE_ORDER=["frutta","pane","fresco","latte","carne","colazione","dispensa","snack","surgelati","bevande","casa","igiene","bimbi","salute","animali","casalinghi","biancheria","elettro","abbigliamento","fai-da-te","cartoleria","tempo-libero","tabacchi"];
function aisleKeys(){
  const have=AISLES.map(a=>a[0]);
  return [...AISLE_ORDER.filter(k=>have.includes(k)),...have.filter(k=>!AISLE_ORDER.includes(k)),"altro"];
}
const AISLE_OTHER=["altro","🛍️","Altro"];
function aisleInfo(key){ const a=AISLES.find(x=>x[0]===key); return a?{key:a[0],emoji:a[1],name:a[2]}:{key:"altro",emoji:AISLE_OTHER[1],name:AISLE_OTHER[2]}; }
/* Le parole di ogni reparto diventano una sola espressione, con quelle lunghe prima:
   così in "detersivo lavastoviglie" vince "detersivo lavastoviglie" e non "detersivo". */
const AISLE_RE=(()=>{
  const splitTop=s=>{ const out=[]; let buf="",d=0,esc=false;
    for(const ch of s){
      if(esc){buf+=ch;esc=false;continue;}
      if(ch==="\\"){buf+=ch;esc=true;continue;}
      if(ch==="(")d++; else if(ch===")")d--; else if(ch==="[")d++; else if(ch==="]")d--;
      if(ch==="|"&&d===0){out.push(buf);buf="";} else buf+=ch;
    }
    out.push(buf); return out.filter(Boolean);
  };
  return AISLES.map(a=>[a[0], new RegExp("\\b(?:"+splitTop(a[3]).sort((x,y)=>y.length-x.length).join("|")+")\\b","i")]);
})();
/* Pulisce il testo prima di cercare: minuscole, via accenti, quantità, unità di misura,
   marche fra parentesi lasciate (a volte dicono di che prodotto si tratta). */
function aisleText(text){
  let t=String(text||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"");
  t=t.replace(/[()\[\]{}]/g," ");
  t=t.replace(/[^a-z0-9'\s-]/g," ");
  t=t.replace(/\b\d+(?:[.,]\d+)?\s*(?:x|pz|pezz\w*|gr?|kg|ml|cl|lt?|litr\w*|conf\w*|bott\w*|bust\w*|rotol\w*|vasett\w*|lattin\w*)\b/g," ");
  t=t.replace(/\b\d+\s*x\b|\bx\s*\d+\b|\b\d+\b/g," ");
  return t.replace(/\s+/g," ").trim();
}
/* Sceglie il reparto: vince la parola più lunga trovata nel testo, non il primo reparto
   dell'elenco. Se non trova niente resta "altro". */
function guessAisle(text){
  const t=aisleText(text);
  if(!t) return "altro";
  let best="altro",bestLen=0;
  for(const [key,re] of AISLE_RE){
    const m=t.match(re);
    if(m && m[0].length>bestLen){ bestLen=m[0].length; best=key; }
  }
  return best;
}
/* "2 latte", "latte x2", "3 pz uova" → quantità separata dal nome (non tocca "500 g pasta"). */
function parseQty(text){
  let t=String(text||"").trim(), qty=1;
  let m=t.match(/^(\d{1,2})\s*(?:x|×|pz\.?|pezzi|conf\.?|confezioni)?\s+(?!(?:g|gr|kg|ml|cl|l|lt|litri?|grammi)\b)(.+)$/i);
  if(m){ qty=Number(m[1]); t=m[2]; }
  else if((m=t.match(/^(.+?)\s*(?:x|×)\s*(\d{1,2})$/i))){ t=m[1]; qty=Number(m[2]); }
  return {text:t.trim(),qty:Math.min(99,Math.max(1,qty||1))};
}
function newListItem(rawText,extra={}){
  const {text,qty}=parseQty(rawText);
  return {id:uid(),text:text.slice(0,120),qty,price:null,done:false,code:"",image:"",url:"",photo:"",aisle:guessAisle(text),forWhom:"both",addedBy:myPerson(),...extra};
}
/* Noi Due 1.17.0 — Acquisti tracciati per davvero.
   Un prodotto conta come "comprato" nel momento in cui lo segni nel carrello (spunta o scorri a destra),
   una sola volta: se lo togli dal carrello per errore il conteggio torna indietro. Per ogni prodotto
   l'app ricorda le ultime 12 date di acquisto, così capisce ogni quanto lo comprate e quando è ora
   di ricomprarlo ("⏰ da ricomprare"). */
function historyKey(text){ return normName(parseQty(text).text); }
/* 1.60.0 — Lista Spesa: dove va un prodotto. "always" = ricorrente (torna dopo l'acquisto, è anche la lista base),
   "next" = da comprare la prossima volta (una volta sola: dopo l'acquisto torna nel generale), "once" = in generale. */
/* 1.61.0 — quantità del prodotto (peso, volume, confezione): "500 g", "1,5 l", "2 conf". I pezzi restano in qty. */
function normSize(v){
  let t=String(v||"").replace(/[<>"]/g,"").replace(/\s+/g," ").trim().slice(0,20); if(!t) return "";
  const m=/^(\d+(?:[.,]\d+)?)\s*(g|gr|grammi|kg|ml|cl|l|lt|litri?|pz|pezzi|conf\.?|confezioni?)$/i.exec(t);
  if(!m) return t;
  const u={g:"g",gr:"g",grammi:"g",kg:"kg",ml:"ml",cl:"cl",l:"l",lt:"l",litro:"l",litri:"l",pz:"pz",pezzi:"pz"}[m[2].toLowerCase()]||"conf";
  return `${m[1].replace(".",",")} ${u}`;
}
/* 1.62.0 — LISTA SPESA RIFATTA. In testa "Lista della spesa" (quello da prendere): i ricorrenti + le cose per la
   prossima volta, in un elenco solo. Sotto "Altri prodotti": l'elenco dei prodotti che comprate ogni tanto, non da
   prendere adesso (tocca ＋ per metterne uno nella lista). Quando si spunta un prodotto resta al suo posto con la ✓;
   uscendo dalla lista (o con "Fine spesa"): i ricorrenti tornano da prendere, quelli presi da Altri prodotti ci
   tornano, quelli aggiunti solo per questa volta (oneOff) spariscono (restano negli Acquisti 🕘).
   "always" = ricorrente · "next" = nella lista per la prossima volta · "once" = in Altri prodotti. */
/* nella Spesa un prodotto aggiunto (preferiti, incolla, dieta, foto…) va nella lista della spesa */
function toShopList(l,it){ if(l&&it&&listKind(l)==="shopping"&&!it.always&&!it.next){ it.next=true; it.oneOff=false; it.done=false; } return it; }
function itemPlace(it){ return it.always?"always":it.next?"next":"once"; }
function setItemPlace(list,it,place,{oneOff=false}={}){
  if(!list||!it) return;
  const k=normName(parseQty(it.text).text);
  list.template=(list.template||[]).filter(t=>normName(parseQty(t).text)!==k);
  it.always=place==="always"; it.next=place==="next"; it.oneOff=place==="next"&&!!oneOff;
  if(place==="once") it.done=false;
  if(it.always) list.template.push(it.qty>1?`${it.qty} ${it.text}`:it.text);
}
/* fine spesa: cosa succede ai prodotti presi (solo nella lista Spesa) */
function shopRestock(l,arr){
  const del=[];
  (arr||[]).forEach(i=>{
    if(i.always){ i.done=false; i.counted=""; }
    else if(i.next&&i.oneOff) del.push(i.id);
    else { i.next=false; i.oneOff=false; i.done=false; i.counted=""; }
  });
  if(del.length){ markDeleted(del); l.items=l.items.filter(i=>!del.includes(i.id)); }
}
const ITEM_PLACES={always:["🔁","Ricorrente","sempre nella lista della spesa: dopo l'acquisto torna da prendere"],next:["🛒","Prossima volta","nella lista della spesa per questa volta; dopo l'acquisto torna in Altri prodotti"],once:["📦","Altri prodotti","nell'elenco dei prodotti, non da prendere adesso"]};
function markBought(list,it){
  if(!list||!it||it.counted) return;
  if(isTodoList(list)){ it.counted=todayISO(); it.boughtAt=new Date().toISOString(); it.doneBy=myPerson()||""; logTodoDone(list,it,it.boughtAt); return; }
  if(!list.history||typeof list.history!=="object") list.history={};
  const k=historyKey(it.text); if(!k||k.startsWith("carico")) return;
  const today=todayISO();
  const h=list.history[k]||{text:it.text,count:0,last:"",aisle:it.aisle||"",dates:[],qty:1};
  h.count+=1; h.text=parseQty(it.text).text; h.aisle=it.aisle||h.aisle||guessAisle(it.text); h.qty=it.qty||1;
  h.dates=[...(Array.isArray(h.dates)?h.dates:[]).filter(d=>d!==today),today].slice(-12);
  h.last=today; list.history[k]=h; it.counted=today;
  // Acquisti nel tempo: data e ora automatiche, chi l'ha preso.
  const at=new Date().toISOString();
  if(!Array.isArray(list.purchases)) list.purchases=[];
  list.purchases.push({id:uid(),itemId:it.id,text:parseQty(it.text).text,qty:it.qty||1,aisle:it.aisle||guessAisle(it.text),at,by:myPerson()||"",...(Number(it.price)>0?{price:Math.round(Number(it.price)*100)/100}:{})}); /* 1.54.0 — NF5: prezzo all'acquisto */
  if(list.purchases.length>LOG_MAX) foldPurchases(state,list); // v1.51.0 — F10: i mesi più vecchi diventano un riassunto
  it.boughtAt=at;
}
function unmarkBought(list,it){
  if(!list||!it||!it.counted) return;
  if(isTodoList(list)){ const drop=(list.doneLog||[]).filter(e=>e.itemId===it.id&&e.at===it.boughtAt); if(drop.length){ markDeleted(drop.map(e=>e.id)); list.doneLog=list.doneLog.filter(e=>!drop.includes(e)); } it.counted=""; it.boughtAt=""; it.doneBy=""; return; }
  const k=historyKey(it.text), h=list.history&&list.history[k];
  if(h){
    h.count-=1;
    if(Array.isArray(h.dates)&&h.dates[h.dates.length-1]===it.counted&&it.counted===todayISO()) h.dates.pop();
    if(h.count<=0) delete list.history[k]; else h.last=(h.dates&&h.dates[h.dates.length-1])||h.last;
  }
  // Tolto dal carrello per errore: non era un acquisto, sparisce anche dalla cronologia.
  if(Array.isArray(list.purchases)){ const drop=list.purchases.filter(p=>p.itemId===it.id&&(!it.boughtAt||p.at===it.boughtAt)); if(drop.length){ markDeleted(drop.map(p=>p.id)); list.purchases=list.purchases.filter(p=>!drop.includes(p)); } }
  it.counted=""; it.boughtAt="";
}
/* Data e ora leggibili: "oggi 14:32", "ieri 09:10", "3 ott 18:20". */
function whenLabel(iso){
  const d=new Date(iso); if(!Number.isFinite(d.getTime())) return "";
  const hm=`${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  const day=`${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`, diff=daysBetweenISO(day,todayISO());
  if(diff===0) return `oggi ${hm}`;
  if(diff===1) return `ieri ${hm}`;
  return `${d.getDate()} ${MESI_BREVI[d.getMonth()].toLowerCase()}${d.getFullYear()!==new Date().getFullYear()?" "+d.getFullYear():""} ${hm}`;
}
function dayHeading(iso){
  const d=new Date(iso), day=`${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`, diff=daysBetweenISO(day,todayISO());
  if(diff===0) return "Oggi"; if(diff===1) return "Ieri";
  return `${["Domenica","Lunedì","Martedì","Mercoledì","Giovedì","Venerdì","Sabato"][d.getDay()]} ${d.getDate()} ${MESI[d.getMonth()].toLowerCase()}${d.getFullYear()!==new Date().getFullYear()?" "+d.getFullYear():""}`;
}
/* Cestino delle liste: ogni prodotto eliminato con data e ora. */
function trashListItem(list,it){
  if(!Array.isArray(list.trash)) list.trash=[];
  list.trash.unshift({id:uid(),text:it.text,qty:it.qty||1,price:it.price||null,aisle:it.aisle||"",forWhom:it.forWhom||"both",url:it.url||"",image:it.image||"",deletedAt:new Date().toISOString(),by:myPerson()||""});
  if(list.trash.length>200) list.trash.length=200;
  return list.trash[0];
}
function restoreTrashEntry(list,entryId){
  const i=(list.trash||[]).findIndex(x=>x.id===entryId); if(i<0) return null;
  const e=list.trash.splice(i,1)[0];
  markDeleted(e.id); // la voce del cestino non torna con la sincronizzazione
  const it=newListItem(e.text,{aisle:e.aisle,price:e.price,forWhom:e.forWhom,url:e.url,image:e.image}); it.qty=e.qty||1;
  list.items.push(toShopList(list,it)); return it;
}
// Compatibilità con i punti che "chiudono" la spesa: conta solo ciò che non è già stato contato.
function recordPurchased(list,items){ items.forEach(i=>markBought(list,i)); }
function daysBetweenISO(a,b){ return Math.round((Date.parse(b+"T12:00:00")-Date.parse(a+"T12:00:00"))/86400000); }
function purchaseStats(h){
  const ds=[...new Set(Array.isArray(h.dates)?h.dates:[])].sort();
  let every=null;
  if(ds.length>=2){
    const gaps=[]; for(let i=1;i<ds.length;i++){ const g=daysBetweenISO(ds[i-1],ds[i]); if(g>0) gaps.push(g); }
    if(gaps.length){ gaps.sort((a,b)=>a-b); every=gaps[Math.floor(gaps.length/2)]; }
  }
  const since=h.last?Math.max(0,daysBetweenISO(h.last,todayISO())):null;
  return {every,since,ratio:every&&since!=null?since/every:null};
}
/* Suggerimenti "smart": frequenza (quante volte), regolarità (ogni quanti giorni) e tempo dall'ultimo
   acquisto. Prima i prodotti "da ricomprare", poi i più comprati; esclusi quelli già in lista o nel carrello. */
function smartSuggestions(list,max=40){
  if(isTodoList(list)) return [];
  const inList=new Set((list.items||[]).map(i=>historyKey(i.text)));
  return Object.entries(list.history||{}).filter(([k,h])=>h&&h.text&&!inList.has(k)).map(([k,h])=>{
    const st=purchaseStats(h);
    let score=Math.log2(1+(h.count||1))*2;
    if(st.ratio!=null) score+=st.ratio>=0.85?5+Math.min(3,st.ratio):st.ratio*3;
    else if(st.since!=null) score+=Math.max(0,1.5-st.since/30);
    if(st.since===0) score-=4;
    return {...h,key:k,...st,score,isDue:st.ratio!=null&&st.ratio>=0.85&&st.since>0};
  }).sort((a,b)=>b.score-a.score||b.count-a.count).slice(0,max);
}
function suggestionMeta(s){
  const ago=s.since==null?"":s.since===0?"oggi":s.since===1?"ieri":`${s.since} gg fa`;
  if(s.isDue) return `⏰ Da ricomprare · ogni ~${s.every} gg`;
  const parts=[`${s.count} ${s.count===1?"volta":"volte"}`];
  if(s.every) parts.push(`ogni ~${s.every} gg`);
  if(ago) parts.push(`ultimo ${ago}`);
  return parts.join(" · ");
}
function listSuggestions(list,max=10){ return smartSuggestions(list,max); }
function showActionToast(message,label,fn){
  const toast=appToastEl(); toast.classList.remove("toast-error");

  toast.innerHTML=`<span>${escapeHtml(message)}</span><button type="button">${escapeHtml(label)}</button>`;
  toast.classList.add("show"); toast.style.pointerEvents="auto";
  toast.querySelector("button").onclick=()=>{ fn(); toast.classList.remove("show"); };
  clearTimeout(toast._timer); toast._timer=setTimeout(()=>{ toast.classList.remove("show"); toast.style.pointerEvents=""; },4500);
}
function isFavorite(text){ const k=normName(parseQty(text).text); return (state.favorites||[]).some(f=>normName(f.text)===k); }
function setFavorite(text,on,aisle=""){
  if(!Array.isArray(state.favorites)) state.favorites=[];
  const clean=parseQty(text).text, k=normName(clean);
  const idx=state.favorites.findIndex(f=>normName(f.text)===k);
  if(on && idx<0) state.favorites.push({id:uid(),text:clean,aisle:aisle||guessAisle(clean)});
  if(!on && idx>=0){ markDeleted(state.favorites[idx].id); state.favorites.splice(idx,1); }
}
function openFavorites(listId,onAdded){
  openSheet("tpl-favorites",(node,close)=>{
    const box=node.querySelector("#favList"), addBtn=node.querySelector("#favAddBtn"), newInput=node.querySelector("#favNewInput");
    const picked=new Set();
    function paint(){
      const l=state.lists.find(x=>x.id===listId);
      const inList=new Set((l?.items||[]).filter(i=>!i.done).map(i=>normName(i.text)));
      const favs=(state.favorites||[]).slice().sort((a,b)=>a.text.localeCompare(b.text,"it"));
      node.querySelector("#favEmpty").hidden=favs.length>0;
      box.innerHTML="";
      favs.forEach(f=>{
        const there=inList.has(normName(f.text));
        const row=document.createElement("div"); row.className="fav-row"+(there?" in-list":"")+(picked.has(f.id)?" picked":"");
        row.innerHTML=`<button type="button" class="fav-pick" aria-pressed="${picked.has(f.id)}"><span class="list-check" aria-hidden="true">${picked.has(f.id)?"✓":""}</span><span class="fav-text">${escapeHtml(aisleInfo(f.aisle||guessAisle(f.text)).emoji)} ${escapeHtml(f.text)}${there?`<small>già in lista</small>`:""}</span></button><button type="button" class="fav-remove" aria-label="Togli ${escapeHtml(f.text)} dai preferiti">✕</button>`;
        row.querySelector(".fav-pick").addEventListener("click",()=>{ if(there) return; picked.has(f.id)?picked.delete(f.id):picked.add(f.id); paint(); });
        row.querySelector(".fav-remove").addEventListener("click",()=>{ picked.delete(f.id); setFavorite(f.text,false); persist(); paint(); });
        box.appendChild(row);
      });
      addBtn.textContent=picked.size?`Aggiungi ${picked.size}`:"Aggiungi";
    }
    const addNew=()=>{ const t=newInput.value.trim(); if(!t){ newInput.focus(); return; } setFavorite(t,true); const f=state.favorites.find(x=>normName(x.text)===normName(parseQty(t).text)); if(f) picked.add(f.id); newInput.value=""; persist(); paint(); newInput.focus(); };
    node.querySelector("#favNewBtn").addEventListener("click",addNew);
    newInput.addEventListener("keydown",e=>{ if(e.key==="Enter"){ e.preventDefault(); addNew(); } });
    addBtn.addEventListener("click",()=>{
      const l=state.lists.find(x=>x.id===listId); if(!l) return close();
      const favs=(state.favorites||[]).filter(f=>picked.has(f.id));
      favs.forEach(f=>l.items.push(toShopList(l,newListItem(f.text,{aisle:f.aisle||guessAisle(f.text)}))));
      persist(); close(); onAdded&&onAdded(favs.length);
    });
    paint();
  });
}
let openSwipeRow=null;
function openListDetail(listId){
  // v1.19.0 — riclassifica i prodotti finiti in "Altro" con i reparti nuovi (es. aspirapolvere).
  { const l0=state.lists.find(l=>l.id===listId); let ch=false;
    /* 1.62.0 — una volta per lista: i prodotti della vecchia Dispensa passano nei reparti nuovi (colazione, snack, fresco, tabacchi) */
    let re162=false; try{ const k="noidue_aisle162_"+listId; re162=!localStorage.getItem(k); if(re162) localStorage.setItem(k,"1"); }catch(e){}
    (l0?.items||[]).forEach(i=>{ if(!i.aisle||i.aisle==="altro"||(re162&&i.aisle==="dispensa")){ const g=guessAisle(i.text); if(g!=="altro"&&g!==i.aisle){ i.aisle=g; ch=true; } } }); if(ch) persist(); }
  openSheet("tpl-list-detail",(node,close)=>{
    const input=node.querySelector("#listItemInput"), priceInput=node.querySelector("#listPriceInput");
    const list=()=>state.lists.find(l=>l.id===listId);
    let lastAddedId=null;
    // v1.48.0 — Lista To-do: niente prezzi, reparti, foto e acquisti; contano chi lo fa e la scadenza.
    const TD=isTodoList(list()); node.classList.toggle("is-todo",TD);
    /* v1.52.0 — Lista Spesa divisa in "Da acquistare" e "Acquistati sempre" (it.always). Tieni premuto un prodotto per
       spostarlo da una parte all'altra; gli acquistati sempre sono anche la "lista base". */
    const SHOP=!TD&&listKind(list())==="shopping";
    /* 1.60.0 — tieni premuto un prodotto della Spesa: scegli se è ricorrente, da prendere la prossima volta o in generale */
    function toggleAlways(it,anchor){
      const l=list(); if(!l) return;
      const cur=itemPlace(it);
      const items=Object.entries(ITEM_PLACES).map(([k,[em,lab,sub]])=>({key:k,emoji:em,label:lab,sub,active:k===cur}));
      const pick=k=>{ if(!ITEM_PLACES[k]||k===cur) return; setItemPlace(l,it,k); save();
        showToast(k==="always"?`🔁 “${it.text}” ricorrente nella lista della spesa`:k==="next"?`🛒 “${it.text}” nella lista della spesa`:`📦 “${it.text}” in Altri prodotti`); };
      if(window.SuitePop&&anchor) openPick(anchor,it.text,items,pick); else pick(cur==="always"?"once":"always");
    }
    // v1.49.0 — filtro per persona (to-do), modalità negozio, suggerimento dei gesti solo le prime volte.
    let shopOn=false, shopLock=null;
    let tdWho=(()=>{ try{ return localStorage.getItem("noidue_todo_who")||"all"; }catch(e){ return "all"; } })();
    const passWho=i=>!TD||tdWho==="all"||(tdWho==="both"?(i.forWhom!=="a"&&i.forWhom!=="b"):i.forWhom===tdWho);
    const hintN=(()=>{ let n=0; try{ n=(Number(localStorage.getItem("noidue_hint_n"))||0)+1; localStorage.setItem("noidue_hint_n",String(n)); }catch(e){} return n; })();
    if(TD){ input.placeholder="Cosa c'è da fare?"; input.setAttribute("aria-label","Cosa c'è da fare"); }
    function save(){ persist(); renderCoupleLists(); paint(); }
    function removeItem(it,{purchased=false}={}){
      const l=list(), idx=l.items.findIndex(x=>x.id===it.id); if(idx<0) return;
      l.items.splice(idx,1); if(purchased) recordPurchased(l,[it]); markDeleted(it.id);
      const entry=trashListItem(l,it); save();
      showActionToast(`🗑 “${it.text}” nel cestino`,"Annulla",()=>{ const cur=list(); if(!cur) return; if(entry){ restoreTrashEntry(cur,entry.id); } else { const back=newListItem(it.text,{aisle:it.aisle,price:it.price,forWhom:it.forWhom}); back.qty=it.qty||1; cur.items.push(back); } save(); });
    }
    /* Cosa che si ripete: segnarla come fatta la sposta alla prossima scadenza (si può annullare). */
    function doneRepeating(it){
      const l=list(); if(!l) return;
      const prev={due:it.due,lastDone:it.lastDone||"",lastDoneBy:it.lastDoneBy||""}, at=new Date().toISOString();
      const entry=logTodoDone(l,it,at);
      it.due=nextRepeatDue(it); it.lastDone=at; it.lastDoneBy=myPerson()||"";
      if(navigator.vibrate) navigator.vibrate(12);
      save();
      const di=dueInfo(it.due);
      showActionToast(`✓ Fatto · torna ${di?di.full.toLowerCase():""}`,"Annulla",()=>{ const cur=list(), x=cur?.items.find(i=>i.id===it.id); if(!x) return;
        Object.assign(x,prev); cur.doneLog=(cur.doneLog||[]).filter(e=>e.id!==entry.id); markDeleted(entry.id); save(); });
    }
    function itemRow(it){
      const wrap=document.createElement("div");
      wrap.className="list-swipe-wrap";
      const fav=isFavorite(it.text);
      if(it.id===lastAddedId){ wrap.classList.add("ls-new"); lastAddedId=null; }
      wrap.innerHTML=`<span class="list-actions" aria-hidden="true"><button type="button" class="list-act-edit" tabindex="-1" aria-label="Modifica"><span class="la-ico">✎</span><small>Modifica</small></button><button type="button" class="list-act-fav${fav?" on":""}" tabindex="-1" aria-label="${fav?"Togli dai preferiti":"Aggiungi ai preferiti"}"><span class="la-ico">${fav?"★":"☆"}</span><small>${fav?"Togli":"Preferito"}</small></button><button type="button" class="list-act-del" tabindex="-1" aria-label="Elimina"><span class="la-ico">🗑️</span><small>Elimina</small></button></span>`;
      const row=document.createElement("div");
      wrap.appendChild(row);
      const CAT=SHOP&&!it.always&&!it.next;
      row.className="list-item"+(it.done&&!CAT?" done":"")+(CAT?" ls-cat":"")+(SHOP&&it.always?" ls-rec":"");
      row.style.setProperty("--ac",aisleColor(it.aisle||guessAisle(it.text)));
      row.setAttribute("role","button"); row.tabIndex=0;
      const pic=photoSrc(it.photo)||it.image||(Array.isArray(it.links)?it.links.find(k=>k.image)?.image:"")||"";
      const who=(it.forWhom==="a"||it.forWhom==="b"?`<small class="list-for" style="color:${safeColor(personColor(it.forWhom))}">solo ${escapeHtml(personName(it.forWhom))}</small>`:"")
        +(it.addedBy&&it.addedBy!==myPerson()?`<small class="list-by" style="color:${safeColor(personColor(it.addedBy))}">da ${escapeHtml(personName(it.addedBy))}</small>`:it.via?`<small class="list-by">da ${escapeHtml(it.via)}</small>`:"");
      row.innerHTML=`<span class="list-swipe-bg" aria-hidden="true"><span>${CAT?"＋ Nella lista":it.done?"↩︎ Da comprare":"✓ Acquistato"}</span><span></span></span>
        <button type="button" class="list-check-btn" aria-label="${CAT?"Metti nella lista della spesa":it.done?"Rimetti da comprare":"Segna come acquistato"}: ${escapeHtml(it.text)}"><span class="list-check" aria-hidden="true">${CAT?"＋":it.done?"✓":""}</span></button>
        <span class="list-thumb">${pic?`<img src="${escapeHtml(pic)}" alt="" loading="lazy" referrerpolicy="no-referrer">`:""}</span>
        <span class="list-text"><span class="li-name">${it.qty>1?`<b class="list-qty">${it.qty}×</b> `:""}${escapeHtml(it.text)}${it.size?` <span class="list-size">${escapeHtml(it.size)}</span>`:""}${fav?` <span class="list-fav" aria-label="preferito">★</span>`:""}${it.prio==="high"&&!it.done?` <span class="list-prio" aria-label="urgente">🔥</span>`:""}</span>${who||(it.done&&it.boughtAt)?`<span class="li-sub">${who}${it.done&&it.boughtAt?`<small class="list-when">✓ ${escapeHtml(whenLabel(it.boughtAt))}</small>`:""}</span>`:""}</span>
        <span class="list-price">${it.price?(balancesHidden?"••••":fmt(it.price*(it.qty||1))):""}</span>
        <button type="button" class="list-del" aria-label="Dettagli di ${escapeHtml(it.text)}">›</button>`;
      if(TD){
        const di=dueInfo(it.due), mine=it.forWhom==="a"||it.forWhom==="b";
        const meta=(di&&!it.done?`<small class="td-due td-${di.cls}">${di.icon} ${escapeHtml(di.label)}</small>`:"")
          +(it.repeat?`<small class="td-rep">🔁 ${escapeHtml(REPEATS[it.repeat].toLowerCase())}</small>`:"")
          +(mine?`<small class="td-who" style="--pc:${safeColor(personColor(it.forWhom))}">${escapeHtml(personName(it.forWhom))}</small>`:"")
          +(it.done&&it.boughtAt?`<small class="list-when">✓ ${escapeHtml(whenLabel(it.boughtAt))}${it.doneBy?` · ${escapeHtml(personName(it.doneBy))}`:""}</small>`:"");
        row.classList.add("td-item"); if(di&&di.cls==="late"&&!it.done) row.classList.add("td-late");
        row.style.setProperty("--ac",it.done?"var(--line)":di?(di.cls==="late"?"var(--rust)":di.cls==="today"?"#D4A83A":"var(--emerald)"):(mine?safeColor(personColor(it.forWhom)):"color-mix(in srgb,var(--ink) 22%,transparent)"));
        row.innerHTML=`<span class="list-swipe-bg" aria-hidden="true"><span>${it.done?"↩︎ Da fare":"✓ Fatto"}</span><span></span></span>
        <button type="button" class="list-check-btn" aria-label="${it.done?"Rimetti da fare":"Segna come fatto"}: ${escapeHtml(it.text)}"><span class="list-check" aria-hidden="true">${it.done?"✓":""}</span></button>
        <span class="list-thumb"></span>
        <span class="list-text"><span class="td-txt">${escapeHtml(it.text)}</span>${meta?`<span class="td-meta">${meta}</span>`:""}</span>
        <span class="list-price"></span>
        <button type="button" class="list-del" aria-label="Dettagli di ${escapeHtml(it.text)}">›</button>`;
      }
      row.querySelector("img")?.addEventListener("error",e=>{ e.target.remove(); });
      row.setAttribute("aria-pressed",String(it.done));
      const toggle=()=>{ if(TD&&it.repeat&&!it.done){ doneRepeating(it); return; }
        if(SHOP&&!it.always&&!it.next){ it.next=true; it.oneOff=false; it.done=false; save(); showToast(`🛒 “${it.text}” nella lista della spesa`); return; } // 1.62.0 — da Altri prodotti alla lista
        it.done=!it.done; if(it.done) markBought(list(),it); else unmarkBought(list(),it); save(); };
      // v1.24.0 — Gesti: scorri a destra = carrello; scorri a sinistra = ✎ Modifica, ★ Preferito, Elimina
      // (uno swipe lungo elimina subito); tieni premuto = scheda del prodotto.
      const OPEN=-252;
      const setOpen=on=>{ wrap.classList.toggle("open",on); if(!on) wrap.classList.remove("swipe-left","swipe-far"); wrap.style.setProperty("--dx",on?`${OPEN}px`:"0px"); if(on){ if(openSwipeRow&&openSwipeRow!==wrap) openSwipeRow._close(); openSwipeRow=wrap; } else if(openSwipeRow===wrap) openSwipeRow=null; };
      wrap._close=()=>setOpen(false);
      let sx=0,sy=0,dx=0,base=0,moved=false,swiping=false,suppress=false,pressTimer=null;
      row.addEventListener("touchstart",e=>{ e.stopPropagation(); if(openSwipeRow&&openSwipeRow!==wrap) openSwipeRow._close();
        const t=e.touches[0]; sx=t.clientX; sy=t.clientY; dx=0; moved=false; swiping=false; base=wrap.classList.contains("open")?OPEN:0;
        pressTimer=setTimeout(()=>{ if(!moved&&!base){ suppress=true; if(navigator.vibrate) navigator.vibrate(15); if(SHOP) toggleAlways(it,row); else openListItem(listId,it.id); } },500); },{passive:true}); // v1.52.0 — nella Spesa: acquistati sempre
      row.addEventListener("touchmove",e=>{ const t=e.touches[0]; dx=t.clientX-sx; if(swiping||Math.abs(dx)>14) e.stopPropagation(); const dy=t.clientY-sy;
        if(Math.abs(dx)>8||Math.abs(dy)>8){ moved=true; clearTimeout(pressTimer); }
        if(!swiping && Math.abs(dx)>14 && Math.abs(dx)>Math.abs(dy)*1.3) swiping=true;
        if(swiping){ const x=Math.max(-340,Math.min(base?0:140,base+dx));
          row.classList.add("swiping"); wrap.classList.toggle("swipe-right",x>0); wrap.classList.toggle("swipe-left",x<0); wrap.classList.toggle("swipe-far",x<-300);
          wrap.style.setProperty("--dx",`${x}px`); } },{passive:true});
      row.addEventListener("touchend",e=>{ clearTimeout(pressTimer);
        if(swiping){ e.stopPropagation(); suppress=true; row.classList.remove("swiping"); wrap.classList.remove("swipe-right","swipe-far");
          const x=base+dx;
          if(x>80&&!base){ setOpen(false); toggle(); }
          else if(x<-300){ setOpen(false); removeItem(it,{purchased:it.done}); }
          else if(x<-50) setOpen(true);
          else { setOpen(false); wrap.classList.remove("swipe-left"); } }
        else if(base&&!moved){ suppress=true; setOpen(false); }
        setTimeout(()=>{ suppress=false; },350); });
      row.addEventListener("touchcancel",()=>{ clearTimeout(pressTimer); row.classList.remove("swiping"); setOpen(wrap.classList.contains("open")); });
      // v1.32.0 — Solo il pallino segna "acquistato"; il resto della riga apre i dettagli.
      const details=()=>openItemSummary(listId,it.id);
      row.addEventListener("click",e=>{ if(suppress||e.target.closest(".list-del")) return; if(wrap.classList.contains("open")){ setOpen(false); return; }
        if(e.target.closest(".list-check-btn")){ e.stopPropagation(); if(navigator.vibrate) navigator.vibrate(8); toggle(); return; }
        details(); });
      activateRowFromKeyboard(row,details);
      row.querySelector(".list-del").addEventListener("click",e=>{ e.stopPropagation(); openItemSummary(listId,it.id); });
      wrap.querySelector(".list-act-edit").addEventListener("click",e=>{ e.stopPropagation(); setOpen(false); openListItem(listId,it.id); });
      wrap.querySelector(".list-act-fav").addEventListener("click",e=>{ e.stopPropagation(); const on=!isFavorite(it.text); setFavorite(it.text,on,it.aisle||""); setOpen(false); save(); showToast(on?`★ “${it.text}” nei preferiti`:`“${it.text}” tolto dai preferiti`); });
      wrap.querySelector(".list-act-del").addEventListener("click",e=>{ e.stopPropagation(); setOpen(false); removeItem(it,{purchased:it.done}); });
      return wrap;
    }
    function paint(){
      if(!node.isConnected){ listDetailRefresh=null; return; }
      const l=list();
      if(!l){ listDetailRefresh=null; close(); return; }
      node.querySelector("#listDetailTitle").textContent=`${l.emoji} ${l.name}`;
      if(SHOP){ /* 1.62.0 — una volta per lista: quello che era da comprare in "Altri prodotti" passa nella lista della spesa;
          i prodotti di Altri prodotti non hanno la ✓ (sono un elenco, non cose da prendere) */
        let ch=false, k="noidue_shop162_"+l.id, first=false; try{ first=!localStorage.getItem(k); if(first) localStorage.setItem(k,"1"); }catch(e){}
        l.items.forEach(i=>{ if(i.always||i.next) return;
          if(i.done){ i.done=false; i.counted=""; ch=true; }
          else if(first){ i.next=true; i.oneOff=false; ch=true; } });
        if(ch) persist(); }
      const todo=l.items.filter(i=>!i.done&&passWho(i)), done=l.items.filter(i=>i.done&&passWho(i));
      const todoBox=node.querySelector("#listTodo"), doneBox=node.querySelector("#listDone");
      todoBox.innerHTML="";
      if(TD&&l.sortMode!=="manual"){
        // Per scadenza: in ritardo, oggi, domani, settimana, più avanti, senza data (titoli solo se c'è almeno una data).
        const heads=[["late","⚠️ In ritardo","var(--rust)"],["today","📌 Oggi","#D4A83A"],["tomorrow","Domani","var(--emerald)"],["week","Questa settimana","var(--emerald)"],["later","Più avanti","var(--ink-soft)"],["none","Senza scadenza","var(--ink-soft)"]];
        const bucket=i=>dueInfo(i.due)?.bucket||"none", anyDue=todo.some(i=>i.due);
        const sorted=todo.slice().sort((a,b)=>(a.due||"9999").localeCompare(b.due||"9999"));
        heads.forEach(([key,label,color])=>{ const its=sorted.filter(i=>bucket(i)===key); if(!its.length) return;
          if(anyDue){ const h=document.createElement("p"); h.className="list-aisle td-head"; h.textContent=`${label} · ${its.length}`; h.style.setProperty("--ac",color); todoBox.appendChild(h); }
          its.forEach(it=>todoBox.appendChild(itemRow(it))); });
      } else if(SHOP){
        // v1.52.0 — Da acquistare (urgenti in cima, poi i reparti) e Acquistati sempre (per reparto)
        const order=aisleKeys(), aisleOfItem=i=>{ const k=i.aisle||guessAisle(i.text); return order.includes(k)?k:"altro"; };
        const byAisle=its=>{ if(l.sortMode==="manual"){ its.forEach(it=>todoBox.appendChild(itemRow(it))); return; }
          order.forEach(key=>{ const g=its.filter(i=>aisleOfItem(i)===key); if(!g.length) return;
            const a=aisleInfo(key), h=document.createElement("p"); h.className="list-aisle"; h.innerHTML=`<span>${a.emoji} ${escapeHtml(a.name)}</span><i>${g.length}</i>`; h.style.setProperty("--ac",aisleColor(a.key));
            todoBox.appendChild(h); g.forEach(it=>todoBox.appendChild(itemRow(it))); }); };
        const sec=(txt,n,cls,sub="")=>{ const h=document.createElement("div"); h.className="list-section "+cls; h.innerHTML=`<div><b>${txt}</b>${sub?`<small>${sub}</small>`:""}</div><span>${n}</span>`; todoBox.appendChild(h); };
        // 1.62.0 — Lista della spesa (ricorrenti + prossima volta, presi compresi: restano al loro posto con la ✓) e Altri prodotti
        const lista=l.items.filter(i=>(i.always||i.next)&&passWho(i)), cat=l.items.filter(i=>!i.always&&!i.next&&passWho(i));
        const presi=lista.filter(i=>i.done).length, daPrendere=lista.length-presi;
        sec("🛒 Lista della spesa",lista.length?`${daPrendere} da prendere${presi?` · ${presi} ${presi===1?"preso":"presi"}`:""}`:"0","ls-list","🔁 ricorrenti e cose per la prossima volta");
        if(lista.length){ const urg=lista.filter(i=>i.prio==="high"&&!i.done);
          if(urg.length){ const h=document.createElement("p"); h.className="list-aisle"; h.textContent=`🔥 Urgenti · ${urg.length}`; h.style.setProperty("--ac","var(--rust)"); todoBox.appendChild(h); urg.forEach(it=>todoBox.appendChild(itemRow(it))); }
          byAisle(lista.filter(i=>!(i.prio==="high"&&!i.done))); }
        else { const p=document.createElement("p"); p.className="list-section-empty"; p.textContent="Vuota. Scrivi qui sopra cosa serve, o tocca ＋ su un prodotto qui sotto."; todoBox.appendChild(p); }
        if(!shopOn){ sec("📦 Altri prodotti",cat.length,"ls-cat-sec","tocca ＋ per metterlo nella lista della spesa");
          if(cat.length) byAisle(cat);
          else { const p=document.createElement("p"); p.className="list-section-empty"; p.textContent="Nessuno."; todoBox.appendChild(p); } }
      } else if(!TD&&l.sortMode!=="manual"){
        // v1.49.0 — gli urgenti in cima, poi i reparti.
        const urg=todo.filter(i=>i.prio==="high");
        if(urg.length){ const h=document.createElement("p"); h.className="list-aisle"; h.textContent=`🔥 Urgenti · ${urg.length}`; h.style.setProperty("--ac","var(--rust)"); todoBox.appendChild(h); urg.forEach(it=>todoBox.appendChild(itemRow(it))); }
        const order=aisleKeys();
        // v1.50.0 — un reparto sconosciuto (dati vecchi o importati) finisce in "Altro": prima l'articolo spariva dalla lista
        const aisleOfItem=i=>{ const k=i.aisle||guessAisle(i.text); return order.includes(k)?k:"altro"; };
        order.forEach(key=>{
          const its=todo.filter(i=>i.prio!=="high"&&aisleOfItem(i)===key);

          if(!its.length) return;
          const a=aisleInfo(key), h=document.createElement("p"); h.className="list-aisle"; h.innerHTML=`<span>${a.emoji} ${escapeHtml(a.name)}</span><i>${its.length}</i>`; h.style.setProperty("--ac",aisleColor(a.key));
          todoBox.appendChild(h); its.forEach(it=>todoBox.appendChild(itemRow(it)));
        });
      } else todo.slice().sort((a,b)=>(b.prio==="high")-(a.prio==="high")).forEach(it=>todoBox.appendChild(itemRow(it)));
      doneBox.innerHTML=""; if(!SHOP) done.forEach(it=>doneBox.appendChild(itemRow(it))); // 1.62.0 — nella Spesa i presi restano al loro posto con la ✓
      node.querySelector("#listEmpty").hidden=l.items.length>0;
      node.querySelector("#listGestureHint").hidden=!l.items.length||hintN>3;
      node.querySelector("#listDoneWrap").hidden=!done.length;
      const sum=arr=>arr.reduce((s,i)=>s+(i.price||0)*(i.qty||1),0);
      const est=sum(SHOP?todo.filter(i=>i.always||i.next):todo), cart=sum(done);
      const parts=[]; if(est>0) parts.push(`Stima da comprare ${balancesHidden?"••••":fmt(est)}`); if(cart>0) parts.push(`acquistato ${balancesHidden?"••••":fmt(cart)}`);
      if(!TD&&est>0){ const np=todo.filter(i=>!i.price).length; if(np) parts.push(`${np} senza prezzo`); }
      if(SHOP){ const ym=todayISO().slice(0,7), mp=(l.purchases||[]).filter(p=>String(p.at).slice(0,7)===ym&&p.price>0); if(mp.length){ const s=mp.reduce((a,p)=>a+p.price*(p.qty||1),0); parts.push(`${MESI[Number(ym.slice(5,7))-1].toLowerCase()}: ${balancesHidden?"••••":fmt(s)} in prodotti`); } } /* 1.54.0 — NF5 */
      node.querySelector("#listTotal").textContent=parts.join(" · ");
      // Filtro per persona (to-do), modalità negozio, prezzi dai link
      { const f=node.querySelector("#tdFilter"); f.hidden=!TD;
        if(TD){ const cnt=k=>l.items.filter(i=>!i.done&&(k==="all"||(k==="both"?(i.forWhom!=="a"&&i.forWhom!=="b"):i.forWhom===k))).length;
          f.innerHTML=[["all","Tutte"],["both","👫 Insieme"],["a",personName("a")],["b",personName("b")]].map(([k,lbl])=>`<button type="button" class="${k===tdWho?"on":""}" data-who="${k}" aria-pressed="${k===tdWho}">${escapeHtml(lbl)} <b>${cnt(k)}</b></button>`).join("");
          f.querySelectorAll("[data-who]").forEach(b=>b.addEventListener("click",()=>{ tdWho=b.dataset.who; try{ localStorage.setItem("noidue_todo_who",tdWho); }catch(e){} paint(); })); } }
      { const pool=SHOP?l.items.filter(i=>i.always||i.next):l.items, all=pool.filter(i=>!i.done).length, got=pool.length-all;
        node.querySelector("#listShopBtn").hidden=TD||!l.items.length;
        node.querySelector("#shopBar").hidden=!shopOn;
        node.querySelector("#shopBarTxt").innerHTML=all?`<b>${all}</b> da prendere · ${got} ${got===1?"preso":"presi"}`:"<b>Tutto preso!</b>";
        const np=TD?0:l.items.filter(i=>!i.done&&!i.price&&i.url).length, pb=node.querySelector("#listPricesBtn");
        pb.hidden=!np&&!pb.disabled; if(!pb.disabled) pb.innerHTML=`<span aria-hidden="true">💶</span>Prezzi dai link (${np})`; }
      const reg=node.querySelector("#listRegisterBtn");
      reg.hidden=!done.length;
      reg.textContent=`🧾 Registra come spesa (${done.length})`;
      const fixed=!!l.restockOnExit;
      node.querySelector("#listDoneTitle").textContent=SHOP?`✓ Presi · ${done.length}`:`✓ Acquistato · ${done.length}`;
      node.querySelector("#listDoneHint").hidden=!fixed;
      if(SHOP) node.querySelector("#listDoneHint").textContent="Con “Fine spesa” (o uscendo dalla lista) i ricorrenti tornano da prendere, gli altri tornano in Altri prodotti; quelli aggiunti solo per questa volta spariscono.";
      node.querySelector("#listClearDone").textContent=SHOP?"✓ Fine spesa":fixed?"↩︎ Rimetti":"Togli";
      node.querySelector("#listSortBtn").textContent=l.sortMode==="manual"?"🗂️ Per reparto":"↕︎ In ordine";
      const baseBtn=node.querySelector("#listBaseBtn"); baseBtn.hidden=!(l.template&&l.template.length);
      node.querySelector("#listGestureHint").hidden=true;
      if(TD){
        node.querySelector("#listEmpty").textContent="Niente da fare.";
        node.querySelector("#listDoneTitle").textContent=`✓ Fatto · ${done.length}`;
        node.querySelector("#listClearDone").textContent="Togli";
        node.querySelector("#listDoneHint").hidden=true;
        reg.hidden=true; node.querySelector("#listTotal").textContent="";
        node.querySelector("#listSortBtn").textContent=l.sortMode==="manual"?"📅 Per scadenza":"↕︎ In ordine";
      }
      // v1.19.0 — niente più striscia "Comprati spesso": gli acquisti stanno nella linguetta 🕘 a destra.
      const sbox=node.querySelector("#listSuggest"); sbox.hidden=true; sbox.innerHTML="";
      const tb=node.querySelector("#listTrashBtn"), tn=(l.trash||[]).length; tb.hidden=!tn; tb.textContent=`🗑 Cestino della lista · ${tn}`;
      paintSide();
    }
    /* Noi Due 1.16.0 — Pannello di aggiunta: bozza con quantità, prezzo, reparto e per chi.
       Il reparto segue quello che scrivi finché non ne scegli uno tu. */
    const lc={qty:1,aisle:"",aisleManual:false,forWhom:"both",due:"",repeat:"",place:"next"};
    const sizeIn=node.querySelector("#lcSizeInput"), placeBox=node.querySelector("#lcPlace"), unitsBox=node.querySelector("#lcUnits");
    const more=node.querySelector("#lcMore"), qtyOut=node.querySelector("#lcQty");
    const picks=node.querySelector("#lcPicks"), urlIn=node.querySelector("#lcUrlInput"), composer=node.querySelector("#listComposer");
    function lcText(){ const t=input.value.trim(), url=extractUrl(t); return url?t.replace(url,"").trim():t; }
    /* v1.32.0 — Un tocco su un menu chiude la tastiera: si aspetta che sia scesa, poi si apre il menu
       vicino al pulsante (altrimenti finirebbe nel punto sbagliato). */
    function afterKeyboard(fn){ const ae=document.activeElement; if(ae&&composer.contains(ae)&&ae.matches("input")){ ae.blur(); setTimeout(fn,320); } else fn(); }
    function lcPaint(){
      const typed=input.value.trim();
      const dirty=!!typed||lc.qty>1||!!priceInput.value.trim()||!!urlIn.value.trim()||lc.aisleManual||lc.forWhom!=="both"||!!lc.due||!!lc.repeat||!!(sizeIn&&sizeIn.value.trim())||lc.place!=="next";
      /* 1.61.0 — quantità del prodotto e (nella Spesa) dove va: Altri prodotti / Ricorrente / Prossima volta */
      { const sr=node.querySelector(".lc-size-row"); if(sr) sr.hidden=TD; }
      if(placeBox){ placeBox.hidden=!SHOP;
        if(SHOP) placeBox.innerHTML=`<span class="lc-place-lbl">Dove va</span>`+[["next","🛒","Lista, per questa volta"],["always","🔁","Lista, ricorrente"],["once","📦","Altri prodotti"]]
          .map(([k,em,lab])=>`<button type="button" class="chip${lc.place===k?" active":""}" data-lcplace="${k}"><span class="em">${em}</span>${lab}</button>`).join(""); }
      more.hidden=!dirty;
      composer.classList.toggle("open",dirty);
      if(!dirty) return;
      if(TD){
        const di=dueInfo(lc.due);
        picks.innerHTML="";
        const wBtn=pickButton({label:"Chi lo fa",emoji:lc.forWhom==="both"?"👫":"●",value:lc.forWhom==="both"?"Tutti e due":personName(lc.forWhom),onOpen:btn=>afterKeyboard(()=>openPick(btn,"Chi lo fa",whoOptions(lc.forWhom),k=>{ lc.forWhom=k; lcPaint(); }))});
        if(lc.forWhom!=="both") wBtn.querySelector(".pb-em").style.color=safeColor(personColor(lc.forWhom));
        const dBtn=pickButton({label:"Scadenza",emoji:di?di.icon:"📅",value:di?di.full:"Nessuna",onOpen:btn=>afterKeyboard(()=>openDuePick(btn,lc.due,v=>{ lc.due=v; lcPaint(); }))});
        picks.append(wBtn,dBtn);
        const rBtn=pickButton({label:"Ripeti",emoji:"🔁",value:lc.repeat?REPEATS[lc.repeat]:"Mai",onOpen:btn=>afterKeyboard(()=>openPick(btn,"Ripeti",repeatOptions(lc.repeat),k=>{ lc.repeat=k==="none"?"":k; if(lc.repeat&&!lc.due) lc.due=todayISO(); lcPaint(); }))});
        const lr=node.querySelector(".lc-linkrow"); let host=lr.querySelector(".td-rep-host"); if(!host){ host=document.createElement("div"); host.className="td-rep-host"; lr.prepend(host); }
        host.innerHTML=""; host.append(rBtn);
        const addBtn=node.querySelector("#listAddBtn"); addBtn.textContent="Aggiungi"; addBtn.disabled=!typed;
        return;
      }
      const parsed=parseQty(lcText());
      if(!lc.aisleManual) lc.aisle=parsed.text?guessAisle(parsed.text):"altro";
      qtyOut.textContent=String(lc.qty>1?lc.qty:parsed.qty);
      const a=aisleInfo(lc.aisle);
      const auto=!lc.aisleManual&&!!parsed.text;
      const whoLabel=lc.forWhom==="a"||lc.forWhom==="b"?`Solo ${personName(lc.forWhom)}`:"Tutti e due";
      picks.innerHTML="";
      const aBtn=pickButton({label:auto?"Reparto · auto":"Reparto",emoji:a.emoji,value:a.name,onOpen:btn=>afterKeyboard(()=>openPick(btn,"Reparto",
        aisleKeys().map(k=>{ const x=aisleInfo(k); return {key:k,emoji:x.emoji,label:x.name,active:k===lc.aisle}; }),
        k=>{ lc.aisle=k; lc.aisleManual=true; lcPaint(); }))});
      const fBtn=pickButton({label:"Per chi",emoji:lc.forWhom==="both"?"👫":"●",value:whoLabel,onOpen:btn=>afterKeyboard(()=>openPick(btn,"Per chi",
        [["both","Tutti e due","👫",""],["a",`Solo ${personName("a")}`,"●",personColor("a")],["b",`Solo ${personName("b")}`,"●",personColor("b")]].map(([k,l,em,c])=>({key:k,label:l,emoji:em,color:c?safeColor(c):"",active:k===lc.forWhom})),
        k=>{ lc.forWhom=k; lcPaint(); }))});
      if(lc.forWhom!=="both") fBtn.querySelector(".pb-em").style.color=safeColor(personColor(lc.forWhom));
      picks.append(aBtn,fBtn);
      const n=Number(qtyOut.textContent)||1;
      const addBtn=node.querySelector("#listAddBtn");
      addBtn.textContent=typed||urlIn.value.trim()?`Aggiungi${n>1?` ${n}×`:""}`:"Aggiungi";
      addBtn.disabled=!(typed||extractUrl(urlIn.value));
    }
    function lcStep(d){ const base=lc.qty>1?lc.qty:parseQty(lcText()).qty; lc.qty=Math.min(99,Math.max(1,base+d)); lcPaint(); }
    // I pulsanti − e + non chiudono la tastiera mentre scrivi.
    ["#lcQtyMinus","#lcQtyPlus"].forEach(id=>node.querySelector(id).addEventListener("mousedown",e=>e.preventDefault()));
    node.querySelector("#lcQtyMinus").addEventListener("click",()=>lcStep(-1));
    node.querySelector("#lcQtyPlus").addEventListener("click",()=>lcStep(1));
    input.addEventListener("input",lcPaint); priceInput.addEventListener("input",lcPaint); urlIn.addEventListener("input",lcPaint);
    if(sizeIn){ sizeIn.addEventListener("input",lcPaint); sizeIn.addEventListener("keydown",e=>{ if(e.key==="Enter"){ e.preventDefault(); add(); } }); }
    if(placeBox){ placeBox.addEventListener("mousedown",e=>e.preventDefault());
      placeBox.addEventListener("click",e=>{ const b=e.target.closest("[data-lcplace]"); if(!b) return; lc.place=b.dataset.lcplace; lcPaint(); }); }
    if(unitsBox){ unitsBox.innerHTML=["g","kg","ml","l","pz","conf"].map(u=>`<button type="button" data-unit="${u}">${u}</button>`).join("");
      unitsBox.addEventListener("mousedown",e=>e.preventDefault());
      unitsBox.addEventListener("click",e=>{ const b=e.target.closest("[data-unit]"); if(!b) return;
        const n=(/^\s*(\d+(?:[.,]\d+)?)/.exec(sizeIn.value)||[])[1]||(b.dataset.unit==="g"||b.dataset.unit==="ml"?"500":"1");
        sizeIn.value=`${n} ${b.dataset.unit}`; lcPaint(); }); }
    // Con la tastiera aperta il pannello si porta in cima e resta fermo lì mentre la lista scorre sotto.
    const lcToTop=()=>{ const head=node.querySelector(".sheet-head"); const top=Math.max(0,composer.offsetTop-(head?head.offsetHeight:0)-6);
      if(node.scrollTop>top+4) node.scrollTo({top,behavior:"smooth"}); };
    composer.addEventListener("focusin",()=>{ composer.classList.add("typing"); setTimeout(lcToTop,60); });
    composer.addEventListener("focusout",()=>setTimeout(()=>{ if(!composer.contains(document.activeElement)) composer.classList.remove("typing"); },0));
    [input,urlIn].forEach(el=>el.addEventListener("keydown",e=>{ if(e.key==="Enter"){ e.preventDefault(); add(); } }));
    node.querySelector("#lcPlusBtn").addEventListener("mousedown",e=>e.preventDefault());
    node.querySelector("#lcPlusBtn").addEventListener("click",()=>{ if(input.value.trim()||extractUrl(urlIn.value)) add(); else input.focus(); });
    function add(){
      if(TD){
        const t=input.value.trim(); if(!t){ input.focus(); return; }
        const it=newListItem("",{forWhom:lc.forWhom,aisle:"",due:lc.due||(lc.repeat?todayISO():""),repeat:lc.repeat||""}); it.text=t.slice(0,120); it.qty=1;
        list().items.push(it); lastAddedId=it.id;
        const keep=composer.contains(document.activeElement);
        input.value=""; priceInput.value=""; urlIn.value="";
        Object.assign(lc,{qty:1,aisle:"",aisleManual:false,forWhom:"both",due:"",repeat:""});
        save(); lcPaint(); if(keep) input.focus();
        showToast(`Aggiunto: ${it.text}`); return;
      }
      const text=input.value.trim();
      const url=extractUrl(urlIn.value)||extractUrl(text);
      if(!text&&!url){ input.focus(); return; }
      const price=parseAmount(priceInput.value);
      const name=url?text.replace(url,"").trim():text;
      const label=name||"Carico il prodotto dal link…";
      const extra={price:price>0?Math.round(price*100)/100:null,url:url||"",forWhom:lc.forWhom};
      if(lc.aisleManual||(name&&lc.aisle)) extra.aisle=lc.aisleManual?lc.aisle:guessAisle(parseQty(label).text);
      /* 1.62.0 — Spesa: se il prodotto c'è già in Altri prodotti, si sposta lui nella lista invece di farne un doppione */
      if(SHOP&&name&&!url){ const k=historyKey(parseQty(name).text), there=list().items.find(i=>historyKey(parseQty(i.text).text)===k);
        if(there&&(there.always||there.next)&&!there.done){ showToast(`“${there.text}” è già nella lista della spesa`); input.value=""; lcPaint(); return; }
        if(there){ if(lc.place==="once"){ showToast(`“${there.text}” è già in Altri prodotti`); input.value=""; lcPaint(); return; }
          there.done=false; there.counted=""; setItemPlace(list(),there,lc.place);
          if(lc.qty>1) there.qty=lc.qty; if(sizeIn&&sizeIn.value.trim()) there.size=normSize(sizeIn.value);
          lastAddedId=there.id; input.value=""; priceInput.value=""; urlIn.value=""; if(sizeIn) sizeIn.value="";
          const rec=lc.place==="always"; Object.assign(lc,{qty:1,aisle:"",aisleManual:false,forWhom:"both",place:"next"}); save(); lcPaint();
          showToast(`🛒 “${there.text}” nella lista della spesa${rec?" (ricorrente)":""}`); return; } }
      const it=newListItem(label,extra);
      if(lc.qty>1) it.qty=lc.qty;
      if(sizeIn&&sizeIn.value.trim()) it.size=normSize(sizeIn.value);
      list().items.push(it);
      if(SHOP) setItemPlace(list(),it,lc.place,{oneOff:lc.place==="next"});
      lastAddedId=it.id;
      const keepFocus=composer.contains(document.activeElement);
      input.value=""; priceInput.value=""; urlIn.value=""; if(sizeIn) sizeIn.value="";
      Object.assign(lc,{qty:1,aisle:"",aisleManual:false,forWhom:"both",place:"next"});
      save(); lcPaint(); if(keepFocus) input.focus();
      showToast(url&&!name?"Aggiunto: leggo il prodotto dal link…":`Aggiunto: ${it.qty>1?it.qty+"× ":""}${it.text}${it.size?" · "+it.size:""}${SHOP?(it.always?" · 🔁 ricorrente":it.next?" · nella lista":" · 📦 in Altri prodotti"):""}`);
      if(url) enrichListItem(listId,it.id,url);
    }
    lcPaint();
    /* ---- v1.17.0 — Cassetto laterale "Spesso / Preferiti" (linguette sul bordo destro, come in RecompApp).
       Tocca un prodotto per aggiungerlo, oppure trascinalo verso sinistra e lascialo sulla lista. ---- */
    function quickAdd(text,{aisle="",qty=1}={}){
      const l=list(); if(!l) return false;
      const k=historyKey(text), there=l.items.find(i=>historyKey(i.text)===k);
      if(there&&SHOP&&!there.always&&!there.next){ toShopList(l,there); lastAddedId=there.id; save(); showToast(`🛒 “${there.text}” nella lista della spesa`); return true; }
      if(there&&!there.done){ showToast(`“${there.text}” è già in lista`); return false; }
      if(there&&there.done){ there.done=false; unmarkBought(l,there); lastAddedId=there.id; save(); showToast(`↩︎ “${there.text}” di nuovo da comprare`); return true; }
      const it=toShopList(l,newListItem(text,{aisle:aisle||guessAisle(text)})); if(qty>1) it.qty=qty;
      l.items.push(it); lastAddedId=it.id; save();
      if(navigator.vibrate) navigator.vibrate(10);
      showToast(`＋ ${it.qty>1?it.qty+"× ":""}${it.text}`);
      return true;
    }
    const side=document.createElement("div"); side.className="ls-tabs"; side.setAttribute("aria-label","Aggiunta rapida");
    side.innerHTML=`<button type="button" class="ls-tab acq" data-ls-tab="acq" aria-label="Acquisti nel tempo"><span class="ls-ic" aria-hidden="true">🕘</span><i class="ls-badge" hidden></i></button><button type="button" class="ls-tab fav" data-ls-tab="fav" aria-label="Preferiti"><span class="ls-ic" aria-hidden="true">★</span></button>`;
    const scrim=document.createElement("div"); scrim.className="ls-scrim"; scrim.hidden=true;
    const drawer=document.createElement("aside"); drawer.className="ls-drawer"; drawer.setAttribute("aria-label","Aggiunta rapida"); drawer.hidden=true;
    drawer.innerHTML=`<div class="ls-dr-head"><div class="ls-seg" role="tablist"><button type="button" data-dr-tab="acq">🕘 Acquisti</button><button type="button" data-dr-tab="fav">★ Preferiti</button></div><button type="button" class="ls-dr-close" aria-label="Chiudi">✕</button></div><p class="ls-dr-hint">Tocca per rimetterlo in lista, oppure trascinalo ← sulla lista</p><div class="ls-dr-list"></div><div class="ls-dr-foot"></div>`;
    document.body.append(scrim,drawer,side);
    if(TD) side.hidden=true;
    /* v1.29.0 — Le linguette coprivano le schede dei prodotti: dopo 5 secondi fermi si
       nascondono fuori dal bordo; appena scorri su o giù (o tocchi la lista) ricompaiono. */
    let lsAwayTimer=null, lsLastY=null;
    const lsShow=()=>{
      side.classList.remove("ls-away");
      clearTimeout(lsAwayTimer);
      lsAwayTimer=setTimeout(()=>{ if(drawer.hidden && node.isConnected) side.classList.add("ls-away"); },5000);
    };
    lsShow();
    node.addEventListener("scroll",lsShow,{passive:true});
    node.addEventListener("touchstart",e=>{ lsLastY=e.touches[0]?.clientY??null; },{passive:true});
    node.addEventListener("touchmove",e=>{ const y=e.touches[0]?.clientY; if(lsLastY!=null && y!=null && Math.abs(y-lsLastY)>8){ lsLastY=y; lsShow(); } },{passive:true});
    let drTab="acq";
    function paintSide(){
      const l=list(); if(!l) return;
      const due=smartSuggestions(l).filter(x=>x.isDue).length, b=side.querySelector(".ls-badge");
      b.hidden=!due; b.textContent=String(due);
      if(!drawer.hidden) paintDrawer();
    }
    function drawerItems(){
      const l=list(); if(!l) return [];
      const inList=new Set(l.items.filter(i=>!i.done).map(i=>historyKey(i.text)));
      if(drTab==="fav") return (state.favorites||[]).slice().sort((a,b)=>a.text.localeCompare(b.text,"it")).map(f=>{ const h=l.history&&l.history[historyKey(f.text)]; const st=h?purchaseStats(h):null;
        return {text:f.text,aisle:f.aisle||guessAisle(f.text),qty:h?.qty||1,meta:h?suggestionMeta({...h,...st,isDue:st.ratio!=null&&st.ratio>=0.85&&st.since>0}):"Preferito",inList:inList.has(historyKey(f.text)),fav:true}; });
      // Acquisti nel tempo: solo ciò che avete davvero preso (tolto dal carrello = non conta), dal più recente.
      const out=[];
      const due=smartSuggestions(l).filter(x=>x.isDue);
      if(due.length){ out.push({head:`⏰ Da ricomprare · ${due.length}`}); due.forEach(x=>out.push({text:x.text,aisle:x.aisle||guessAisle(x.text),qty:x.qty||1,meta:suggestionMeta(x),due:true,inList:inList.has(historyKey(x.text))})); }
      let last="";
      (l.purchases||[]).slice().reverse().forEach(pu=>{
        const h=dayHeading(pu.at); if(h!==last){ out.push({head:h}); last=h; }
        const d=new Date(pu.at);
        out.push({text:pu.text,aisle:pu.aisle||guessAisle(pu.text),qty:pu.qty||1,label:`${pu.qty>1?pu.qty+"× ":""}${pu.text}`,meta:`${pad2(d.getHours())}:${pad2(d.getMinutes())}${pu.by?` · ${personName(pu.by)}`:""}`,inList:inList.has(historyKey(pu.text))});
      });
      return out;
    }
    function paintDrawer(){
      drawer.querySelectorAll("[data-dr-tab]").forEach(b=>{ const on=b.dataset.drTab===drTab; b.classList.toggle("on",on); b.setAttribute("aria-selected",String(on)); });
      const items=drawerItems(), box=drawer.querySelector(".ls-dr-list"), foot=drawer.querySelector(".ls-dr-foot");
      box.innerHTML=items.length?items.map((x,i)=>x.head?`<p class="ls-day">${escapeHtml(x.head)}</p>`:`<div class="ls-card${x.due?" due":""}${x.inList?" in":""}" data-i="${i}" role="button" tabindex="0" aria-label="${x.inList?"Già in lista":"Aggiungi"} ${escapeHtml(x.text)}"><span class="ls-em" aria-hidden="true">${emojiIconHtml(aisleInfo(x.aisle).emoji)}</span><span class="ls-tx"><b>${escapeHtml(x.label||x.text)}</b><small>${escapeHtml(x.meta)}</small></span><span class="ls-add" aria-hidden="true">${x.inList?"✓":"＋"}</span></div>`).join("")
        :`<p class="ls-empty">${drTab==="fav"?"Nessun preferito.":"Nessun acquisto."}</p>`;
      const due=items.filter(x=>!x.head&&x.due&&!x.inList);
      foot.innerHTML=drTab==="fav"?`<button type="button" class="ls-foot-btn" data-manage>★ Gestisci preferiti</button>`:due.length>1?`<button type="button" class="ls-foot-btn primary" data-add-due>＋ Aggiungi i ${due.length} da ricomprare</button>`:"";
      foot.querySelector("[data-manage]")?.addEventListener("click",()=>{ closeDrawer(); openFavorites(listId,n=>{ save(); if(n) showToast(`${n} ${n===1?"preferito aggiunto":"preferiti aggiunti"}`); }); });
      foot.querySelector("[data-add-due]")?.addEventListener("click",()=>{ let n=0; due.forEach(x=>{ if(quickAdd(x.text,{aisle:x.aisle,qty:x.qty})) n++; }); if(n) showToast(`${n} prodotti da ricomprare aggiunti`); });
      box.querySelectorAll(".ls-card").forEach(card=>bindDrawerCard(card,items[Number(card.dataset.i)]));
    }
    function bindDrawerCard(card,x){
      let sx=0,sy=0,dragging=false,moved=false,ghost=null,pid=null;
      const zone=()=>node.querySelector("#listTodo");
      const overList=(cx)=>cx<drawer.getBoundingClientRect().left-8;
      card.addEventListener("pointerdown",e=>{ if(e.button>0) return; sx=e.clientX; sy=e.clientY; dragging=false; moved=false; pid=e.pointerId; });
      card.addEventListener("pointermove",e=>{
        if(pid!==e.pointerId) return;
        const dx=e.clientX-sx, dy=e.clientY-sy;
        if(!dragging){
          if(Math.abs(dx)>8||Math.abs(dy)>8) moved=true;
          if(x.inList||!(dx<-12&&Math.abs(dx)>Math.abs(dy)*1.2)) return;
          dragging=true; try{card.setPointerCapture(e.pointerId);}catch(_){}
          ghost=document.createElement("div"); ghost.className="ls-ghost"; ghost.innerHTML=`<span aria-hidden="true">${escapeHtml(aisleInfo(x.aisle).emoji)}</span><b>${escapeHtml(x.text)}</b><i aria-hidden="true">＋</i>`; document.body.appendChild(ghost);
          document.body.classList.add("ls-dragging"); card.classList.add("lifted");
          if(navigator.vibrate) navigator.vibrate(8);
        }
        ghost.style.transform=`translate(${Math.max(6,e.clientX-ghost.offsetWidth*0.5)}px,${e.clientY-ghost.offsetHeight-14}px) rotate(-3deg) scale(${overList(e.clientX)?1.04:1})`;
        document.body.classList.toggle("ls-over",overList(e.clientX));
      });
      const end=e=>{
        if(pid!==e.pointerId) return; pid=null;
        if(dragging){
          const ok=overList(e.clientX);
          document.body.classList.remove("ls-dragging","ls-over"); card.classList.remove("lifted");
          if(ok){ ghost.classList.add("drop"); setTimeout(()=>ghost.remove(),220); quickAdd(x.text,{aisle:x.aisle,qty:x.qty}); zone()?.classList.add("ls-dropped"); setTimeout(()=>zone()?.classList.remove("ls-dropped"),600); }
          else { ghost.classList.add("back"); setTimeout(()=>ghost.remove(),200); }
          dragging=false; return;
        }
        if(e.type==="pointerup"&&!moved&&!x.inList){ card.classList.add("tapped"); quickAdd(x.text,{aisle:x.aisle,qty:x.qty}); }
        else if(e.type==="pointerup"&&!moved&&x.inList) showToast(`“${x.text}” è già in lista`);
      };
      card.addEventListener("pointerup",end); card.addEventListener("pointercancel",end);
      card.addEventListener("keydown",e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); if(!x.inList) quickAdd(x.text,{aisle:x.aisle,qty:x.qty}); } });
    }
    function openDrawer(tab){ drTab=tab||drTab; drawer.hidden=false; scrim.hidden=false; requestAnimationFrame(()=>{ drawer.classList.add("open"); scrim.classList.add("open"); }); paintDrawer(); }
    function closeDrawer(){ drawer.classList.remove("open"); scrim.classList.remove("open"); setTimeout(()=>{ if(!drawer.classList.contains("open")){ drawer.hidden=true; scrim.hidden=true; } },220); lsShow(); }
    side.querySelectorAll("[data-ls-tab]").forEach(b=>b.addEventListener("click",()=>{ const t=b.dataset.lsTab; if(!drawer.hidden&&drTab===t) closeDrawer(); else openDrawer(t); }));
    drawer.querySelectorAll("[data-dr-tab]").forEach(b=>b.addEventListener("click",()=>{ drTab=b.dataset.drTab; paintDrawer(); }));
    drawer.querySelector(".ls-dr-close").addEventListener("click",closeDrawer);
    scrim.addEventListener("click",closeDrawer);
    // Linguette visibili solo quando questa lista è il pannello in primo piano; via tutto quando si chiude.
    const sideObs=new MutationObserver(()=>{
      if(!node.isConnected){ sideObs.disconnect(); side.remove(); drawer.remove(); scrim.remove(); document.body.classList.remove("ls-dragging","ls-over"); return; }
      const sheets=[...document.querySelectorAll("#overlayRoot .sheet")], top=sheets[sheets.length-1]===node;
      side.hidden=!top||TD; if(!top&&!drawer.hidden) closeDrawer();
    });
    sideObs.observe(document.getElementById("overlayRoot"),{childList:true,subtree:true});
    node.querySelector("#listAddBtn").addEventListener("click",add);
    function addMany(lines){
      const l=list(); if(!l||!lines.length) return 0;
      const existing=new Set(l.items.filter(i=>!i.done).map(i=>normName(parseQty(i.text).text)));
      let n=0; const toEnrich=[];
      lines.forEach(riga=>{
        /* v1.28.0 — una riga può essere testo semplice oppure {nome, quantita, reparto}
           (dettato o scontrino): nel secondo caso quantità e reparto arrivano già pronti. */
        const og=typeof riga==="object"&&riga?riga:null;
        const text=String(og?og.nome:riga||"").trim();
        if(!text) return;
        const url=extractUrl(text); const label=url?(text.replace(url,"").trim()||"Carico il prodotto dal link…"):text;
        const extra={url:url||""};
        if(og&&og.reparto&&aisleKeys().includes(og.reparto)) extra.aisle=og.reparto;
        const it=newListItem(label,extra);
        if(TD){ it.text=text.slice(0,120); it.qty=1; it.aisle=""; }
        if(og&&Number(og.quantita)>1) it.qty=Math.min(99,Math.round(Number(og.quantita)));
        if(og&&Number(og.prezzo)>0) it.price=Math.round(Number(og.prezzo)*100)/100/(it.qty||1);
        const k=normName(url||it.text); if(!k||existing.has(k)) return; existing.add(k);
        l.items.push(toShopList(l,it)); if(url) toEnrich.push([it.id,url]); n++; });
      if(n) save();
      toEnrich.forEach(([id,url],i)=>setTimeout(()=>enrichListItem(listId,id,url),i*400));
      return n;
    }
    input.addEventListener("paste",e=>{
      const txt=(e.clipboardData||window.clipboardData)?.getData("text")||"";
      const lines=parseShoppingLines(txt);
      if(lines.length===1 && extractUrl(txt)){ e.preventDefault(); input.value=txt.trim(); add(); return; }
      if(lines.length>1){ e.preventDefault(); const n=addMany(lines); showToast(n?`${n} articoli aggiunti`:"Erano già tutti nella lista"); input.value=""; }
    });
    node.querySelector("#listPasteBtn").addEventListener("click",()=>openListPaste(lines=>{ const n=addMany(lines); showToast(n?`${n} ${n===1?"articolo aggiunto":"articoli aggiunti"}`:"Erano già tutti nella lista"); }));
    node.querySelector("#listSortBtn").addEventListener("click",()=>{ const l=list(); l.sortMode=l.sortMode==="manual"?"aisle":"manual"; save(); });
    node.querySelector("#listBaseBtn").addEventListener("click",()=>{ const n=addMany(list().template||[]); showToast(n?`Lista base: ${n} ${n===1?"articolo aggiunto":"articoli aggiunti"}`:"La lista base è già tutta in lista"); });
    node.querySelector("#listScanBtn").addEventListener("click",()=>openProductScan(item=>{
      list().items.push(toShopList(list(),{...newListItem(item.text||""),...item,qty:1,aisle:guessAisle(item.text),forWhom:"both"}));
      save(); showToast("Aggiunto alla lista");
    }));
    [priceInput].forEach(el=>el.addEventListener("keydown",e=>{ if(e.key==="Enter"){ e.preventDefault(); add(); } }));
    node.querySelector("#listClearDone").addEventListener("click",()=>{ const l=list(), done=l.items.filter(i=>i.done);
      if(TD){ markDeleted(done.map(i=>i.id)); l.items=l.items.filter(i=>!i.done); save(); showToast(`Tolte ${done.length} ${done.length===1?"cosa fatta":"cose fatte"}`); return; }
      if(l.restockOnExit){ recordPurchased(l,done); shopRestock(l,done); save(); showToast("Fine spesa: i ricorrenti tornano da prendere, gli altri in Altri prodotti"); return; }
      recordPurchased(l,done); markDeleted(done.map(i=>i.id)); l.items=l.items.filter(i=>!i.done); save(); showToast("Tolti gli acquistati dalla lista (restano in 🕘 Acquisti)"); });
    node.querySelector("#listFavBtn").addEventListener("click",()=>openDrawer("fav"));
    node.querySelector("#listTrashBtn").addEventListener("click",()=>openListTrash(listId,()=>{ if(node.isConnected) paint(); }));
    // Lista della spesa fissa: uscendo dalla lista i prodotti presi tornano "da comprare".
    const restockWatch=setInterval(()=>{
      if(node.isConnected) return;
      clearInterval(restockWatch);
      try{ if(shopLock) shopLock.release(); }catch(e){} shopLock=null; document.body.classList.remove("nd-shop"); document.removeEventListener("visibilitychange",shopVis);
      const l=state.lists.find(x=>x.id===listId);
      if(!l||!l.restockOnExit) return;
      const done=l.items.filter(i=>i.done); if(!done.length) return;
      recordPurchased(l,done); shopRestock(l,done);
      persist(); renderCoupleLists();
    },400);
    node.querySelector("#listEditBtn").addEventListener("click",()=>{ close(); openListForm(listId); });
    /* 1.56.0 — ⋯ accanto alla matita: apre e chiude gli strumenti (Negozio, Preferiti, Incolla, Lista base, Ordine, Prezzi) */
    { const more=node.querySelector("#listMoreBtn"), tools=node.querySelector("#listTools");
      const setTools=on=>{ tools.hidden=!on; more.setAttribute("aria-expanded",String(on)); };
      more.addEventListener("click",e=>{ e.stopPropagation(); setTools(tools.hidden); });
      tools.addEventListener("click",e=>{ if(e.target.closest(".lc-tool")) setTimeout(()=>setTools(false),0); });
      node.addEventListener("click",e=>{ if(!tools.hidden&&!e.target.closest("#listTools,#listMoreBtn")) setTools(false); }); }
    node.querySelector("#listRegisterBtn").addEventListener("click",()=>{
      const l=list(), done=l.items.filter(i=>i.done);
      if(!done.length) return;
      // Gli articoli "solo Marco / solo Giulia" vengono registrati a parte, come spesa di quella persona.
      const shared=done.filter(i=>i.forWhom!=="a"&&i.forWhom!=="b"), personal=done.filter(i=>i.forWhom==="a"||i.forWhom==="b");
      const sum=arr=>Math.round(arr.reduce((s,i)=>s+(i.price||0)*(i.qty||1),0)*100)/100;
      const ids=new Set(done.map(i=>i.id));
      const label=i=>`${i.qty>1?i.qty+"× ":""}${i.text}`;
      const finish=(payerAcc,date)=>{
        const cur=state.lists.find(x=>x.id===listId);
        const missingPrice=[];
        ["a","b"].forEach(who=>{
          const its=personal.filter(i=>i.forWhom===who); if(!its.length) return;
          const amount=sum(its); if(!(amount>0)){ missingPrice.push(personName(who)); return; }
          const payer=accOwner(payerAcc);
          const mode=payer===who?"personal":(payer==="joint"?"personal":"other");
          state.transactions.push({id:uid(),date:date||todayISO(),amount,type:"expense",name:`${l.name} – solo ${personName(who)}`,categoryId:listCategoryFor(l),
            accountId:payer==="joint"?payerAcc:payerAcc,toAccountId:null,note:its.map(label).join(", ").slice(0,500),split:{mode,pctA:50},groupId:l.groupId,listId:l.id});
        });
        if(cur){ recordPurchased(cur,done); if(cur.restockOnExit) shopRestock(cur,cur.items.filter(i=>ids.has(i.id))); else { markDeleted([...ids]); cur.items=cur.items.filter(i=>!ids.has(i.id)); } }
        persist(); renderAll();
        showToast(missingPrice.length?`Registrata. Gli articoli solo di ${missingPrice.join(" e ")} non avevano prezzo: aggiungili a mano`:"Spesa registrata: articoli tolti dalla lista");
      };
      close();
      if(!shared.length){
        // Solo articoli personali: si chiede solo chi ha pagato tramite il modulo, con importo personale.
        const who=personal[0].forWhom, amount=sum(personal);
        openAddTransaction(null,{split:{mode:"personal",pctA:50},name:`${l.name} – solo ${personName(who)}`,amount,categoryId:listCategoryFor(l),groupId:l.groupId,note:personal.map(label).join(", ").slice(0,500),
          onSaved:t=>{ t.listId=listId; const cur=state.lists.find(x=>x.id===listId); if(cur){ recordPurchased(cur,done); if(cur.restockOnExit) shopRestock(cur,cur.items.filter(i=>ids.has(i.id))); else { markDeleted([...ids]); cur.items=cur.items.filter(i=>!ids.has(i.id)); } } }});
        return;
      }
      const amount=sum(shared);
      openAddTransaction(null,{name:l.name,amount,categoryId:listCategoryFor(l),groupId:l.groupId,note:shared.map(label).join(", ").slice(0,500),
        onSaved:t=>{ t.listId=listId; finish(t.accountId,t.date); }});
      if(!(amount>0)) setTimeout(()=>showToast(personal.length?"Inserisci l'importo degli articoli condivisi (senza quelli personali)":"Inserisci l'importo dello scontrino"),400);
    });
    /* v1.49.0 — Modalità negozio: solo quello che manca, righe grandi, schermo sempre acceso. */
    async function shopLockOn(){ try{ if(shopOn&&navigator.wakeLock&&document.visibilityState==="visible") shopLock=await navigator.wakeLock.request("screen"); }catch(e){} }
    function shopVis(){ if(shopOn&&node.isConnected) shopLockOn(); }
    document.addEventListener("visibilitychange",shopVis);
    function setShop(on){
      shopOn=on; node.classList.toggle("shop-mode",on); document.body.classList.toggle("nd-shop",on); ndPresenceSync(); // v1.51.0 — F13
      if(on){ shopLockOn(); node.scrollTo({top:0}); showToast(navigator.wakeLock?"Modalità negozio: lo schermo resta acceso":"Modalità negozio"); }
      else { try{ if(shopLock) shopLock.release(); }catch(e){} shopLock=null; }
      paint();
    }
    node.querySelector("#listShopBtn").addEventListener("click",()=>setShop(true));
    node.querySelector("#shopExitBtn").addEventListener("click",()=>setShop(false));
    /* v1.49.0 — Prezzi letti dai link degli articoli che non ce l'hanno. */
    node.querySelector("#listPricesBtn").addEventListener("click",async()=>{
      const l=list(); if(!l) return;
      const its=l.items.filter(i=>!i.done&&!i.price&&i.url); if(!its.length) return;
      const btn=node.querySelector("#listPricesBtn"); btn.disabled=true; btn.innerHTML=`<span aria-hidden="true">💶</span>Cerco ${its.length}…`;
      let found=0;
      for(const it of its){ const p=await fetchLinkPreview(it.url).catch(()=>null);
        if(p&&Number(p.price)>0&&!it.price){ it.price=Math.round(Number(p.price)*100)/100; found++; }
        if(p&&p.image&&!it.image&&!it.photo) it.image=p.image; }
      btn.disabled=false; save();
      showToast(found?`Prezzo trovato per ${found} su ${its.length}`:"Nessun prezzo indicato su quei siti");
    });
    listDetailRefresh=paint;
    /* v1.51.0 — F13: "chi sta facendo la spesa". Solo per le liste della spesa: il telefono dice agli altri "sono in questa
       lista" (con la modalità negozio, "sono al negozio"); in cima compare chi c'è dall'altra parte. */
    if(!TD){ node.dataset.ndList=listId; const b=document.createElement("p"); b.className="nd-presence"; b.id="ndPresenceBanner"; b.hidden=true; b.setAttribute("role","status"); node.querySelector(".sheet-head")?.after(b); }
    paint();
    ndPresenceSync();
  });
}
/* v1.51.0 — F13: presenza (vedi suite.js, A.track). Senza sincronizzazione o tempo reale ndPresence resta vuoto e non compare nulla. */
var ndPresence=[];
function ndPresenceSync(){
  const S=window.syncNoiDue; if(!S||typeof S.track!=="function") return;
  const node=document.querySelector("#sheetListDetail[data-nd-list]");
  const visible=document.visibilityState!=="hidden";
  const l=node&&node.isConnected&&visible?state.lists.find(x=>x.id===node.dataset.ndList):null;
  const meta=l&&!isTodoList(l)?{p:myPerson()||"",l:l.id,s:node.classList.contains("shop-mode")?1:0}:null;
  const prev=S.presence&&S.presence.meta;
  if(JSON.stringify(prev||null)!==JSON.stringify(meta)) S.track(meta);
  renderPresenceBanner();
}
function renderPresenceBanner(){
  const b=document.getElementById("ndPresenceBanner"); if(!b) return;
  const node=b.closest("[data-nd-list]"), me=myPerson();
  const here=(ndPresence||[]).filter(m=>m&&m.l===node?.dataset.ndList&&(m.p==="a"||m.p==="b")&&m.p!==me);
  if(!here.length){ b.hidden=true; b.textContent=""; return; }
  const m=here.find(x=>x.s)||here[0];
  b.textContent=m.s?`🛒 ${personName(m.p)} è al negozio con questa lista adesso`:`🛒 ${personName(m.p)} ha aperto questa lista adesso`;
  b.hidden=false;
}
document.addEventListener("visibilitychange",()=>{ try{ ndPresenceSync(); }catch(e){} });
/* Noi Due 1.5.2 — Dati del prodotto da un link (nome, foto, prezzo se il sito lo indica).
   Il browser non può leggere direttamente le pagine di altri siti, quindi passa da Microlink (gratuito, senza chiave). */
const URL_RE=/https?:\/\/[^\s<>"]+/i;
function extractUrl(text){ const m=String(text||"").match(URL_RE); return m?m[0].replace(/[),.;!?]+$/,""):""; }
/* La lettura vera e propria del link sta in suite.js (SuiteLink), condivisa con Style Wishlist:
   una sola copia da correggere se un giorno cambia il servizio. */
function cleanProductTitle(title,publisher){ return window.SuiteLink ? SuiteLink.cleanTitle(title,publisher) : String(title||"").slice(0,120); }
async function fetchLinkPreview(url){ return window.SuiteLink ? SuiteLink.preview(url) : null; }
/* Arricchisce un articolo già in lista con i dati presi dal link. */
async function enrichListItem(listId,itemId,url){
  const p=await fetchLinkPreview(url);
  const l=state.lists.find(x=>x.id===listId), it=l?.items.find(x=>x.id===itemId);
  if(!it) return;
  if(p){
    if(p.title && (!it.text || it.text===url || it.text.startsWith("Carico"))){ it.text=p.title; if(!it.aisle||it.aisle==="altro") it.aisle=guessAisle(p.title); }
    if(p.image && !it.photo) it.image=p.image;
    if(p.price && !it.price) it.price=p.price;
    it.url=p.url||url;
    { const ls=itemLinks(it); if(!ls.some(k=>k.url===it.url)) ls.push({id:uid(),url:it.url,title:p.title||"",price:p.price||null,publisher:p.publisher||siteOf(it.url),image:p.image||"",at:new Date().toISOString()}); }
    showToast(p.price?"Dati del prodotto presi dal sito, prezzo compreso":"Dati del prodotto presi dal sito");
  } else {
    if(it.text.startsWith("Carico")) it.text=(()=>{ try{ return new URL(url).hostname.replace(/^www\./,""); }catch(e){ return "Prodotto dal link"; } })();
    it.url=url;
    { const ls=itemLinks(it); if(!ls.some(k=>k.url===url)) ls.push({id:uid(),url,title:"",price:null,publisher:siteOf(url),image:"",at:new Date().toISOString()}); }
    showToast("Non riesco a leggere il sito: ho salvato il link, scrivi tu il nome");
  }
  persist(); renderCoupleLists(); if(listDetailRefresh) listDetailRefresh();
}
function parseShoppingLines(text){
  let parts=String(text||"").replace(/\r/g,"").split("\n");
  if(parts.filter(p=>p.trim()).length<=1) parts=String(text||"").split(/[,;]/);
  return parts.map(p=>p.replace(/^\s*(?:[-*•·◦▪▫–—]|\d+[.)]|\[[ xX✓]?\]|☐|☑|✅)\s*/,"").replace(/\s+/g," ").trim()).filter(Boolean).slice(0,200);
}
function openListPaste(onAdd){
  openSheet("tpl-list-paste",(node,close)=>{
    const area=node.querySelector("#pasteText"), hint=node.querySelector("#pasteHint"), btn=node.querySelector("#pasteAddBtn");
    const paint=()=>{ const n=parseShoppingLines(area.value).length; btn.textContent=n?`Aggiungi ${n}`:"Aggiungi"; hint.textContent=n?`${n} ${n===1?"articolo":"articoli"} pronti. Ogni riga diventa un articolo.`:"Scrivi o incolla: ogni riga diventa un articolo. Puoi separare anche con la virgola."; };
    area.addEventListener("input",paint);
    // Prova a leggere subito gli appunti (l'iPhone può chiedere conferma con "Incolla").
    if(navigator.clipboard?.readText){ navigator.clipboard.readText().then(t=>{ if(t && !area.value){ area.value=t; paint(); } }).catch(()=>{}); }
    setTimeout(()=>area.focus(),300);
    btn.addEventListener("click",()=>{
      const lines=parseShoppingLines(area.value);
      if(!lines.length){ showToast("Scrivi almeno una cosa da comprare"); area.focus(); return; }
      onAdd(lines); close();
    });
    paint();
  });
}
/* v1.49.1 — Eliminare una lista: dal pulsante in Modifica lista oppure tenendo premuta la lista. Si può annullare. */
async function confirmDeleteList(listId,after){
  const l=state.lists.find(x=>x.id===listId); if(!l) return;
  const n=l.items.length;
  if(!await askConfirm(`Eliminare la lista "${l.name}"${n?` con ${n} ${n===1?"elemento":"elementi"}`:""}?`,{ok:"Elimina",danger:true})) return;
  const copy=JSON.parse(JSON.stringify(l)), pos=state.lists.indexOf(l), ids=[l.id,...l.items.map(i=>i.id)];
  markDeleted(ids); state.lists=state.lists.filter(x=>x.id!==l.id);
  persist(); renderAll(); if(typeof after==="function") after();
  showActionToast(`🗑 Lista “${copy.name}” eliminata`,"Annulla",()=>{
    if(state.lists.some(x=>x.id===copy.id)) return;
    unmarkDeleted(ids);
    state.lists.splice(Math.min(pos,state.lists.length),0,copy); persist(); renderAll(); showToast("Lista ripristinata");
  });
}
function bindListCardMenu(card,l){
  enableLongPressActions(card,{title:`${l.emoji} ${l.name}`,onEdit:()=>openListForm(l.id),onDelete:()=>confirmDeleteList(l.id)});
}
function openListForm(listId=null){
  const l=listId?state.lists.find(x=>x.id===listId):null;
  openSheet("tpl-list-form",(node,close)=>{
    const draft={name:l?.name||"",emoji:l?.emoji||LIST_KINDS.list.emoji,groupId:l?.groupId||defaultGroupId(),kind:l?listKind(l):"list"};
    let emojiTouched=!!l;
    node.querySelector("#listFormTitle").textContent=l?"Modifica lista":"Nuova lista";
    const nameInput=node.querySelector("#listNameInput"); nameInput.value=draft.name;
    const emojiRow=node.querySelector("#listEmojiRow");
    const mountEmoji=()=>buildEmojiField(emojiRow,draft.emoji,v=>{draft.emoji=v;});
    mountEmoji();
    emojiRow.addEventListener("input",()=>{ emojiTouched=true; });
    emojiRow.addEventListener("click",e=>{ if(e.target.closest(".emoji-clear")) emojiTouched=true; });
    const chips=node.querySelector("#listGroupChips");
    const paintGroups=()=>{
      chips.innerHTML=state.groups.map(g=>`<button type="button" class="chip${g.id===draft.groupId?" active":""}" data-group="${escapeHtml(g.id)}"><span class="em">${escapeHtml(g.emoji)}</span>${escapeHtml(g.name)}</button>`).join("");
      chips.querySelectorAll("[data-group]").forEach(b=>b.addEventListener("click",()=>{draft.groupId=b.dataset.group;paintGroups();}));
    };
    paintGroups();
    let paintBase=()=>{};
    const kindGrid=node.querySelector("#listKindGrid"), kindHint=node.querySelector("#listKindHint");
    const paintKind=()=>{
      kindGrid.innerHTML=Object.entries(LIST_KINDS).map(([k,x])=>`<button type="button" class="lk-opt lk-${k}${k===draft.kind?" on":""}" data-kind="${k}" aria-pressed="${k===draft.kind}"><span class="lk-em" aria-hidden="true">${x.emoji}</span><b>${escapeHtml(x.label)}</b><small>${escapeHtml(x.title)}</small></button>`).join("");
      kindGrid.querySelectorAll("[data-kind]").forEach(b=>b.addEventListener("click",()=>{
        draft.kind=b.dataset.kind;
        if(!emojiTouched){ draft.emoji=LIST_KINDS[draft.kind].emoji; mountEmoji(); }
        paintKind();
      }));
      let hint=LIST_KINDS[draft.kind].desc;
      if(l&&listKind(l)!==draft.kind&&l.items.length){
        if(draft.kind==="todo") hint+=" Gli elementi restano: prezzi, reparti e foto vengono solo nascosti.";
        else if(listKind(l)==="todo") hint+=" Le cose da fare diventano articoli da comprare.";
        if(draft.kind==="shopping") hint+=" Quelli già spuntati tornano da comprare quando esci dalla lista.";
      }
      kindHint.textContent=hint;
      node.querySelector("#listGroupRow").hidden=draft.kind==="todo";
      nameInput.placeholder=draft.kind==="todo"?"es. Cose da fare a casa, Trasloco…":draft.kind==="shopping"?"es. Spesa, Supermercato…":"es. Per la casa, Farmacia, Regali…";
      paintBase();
    };
    if(l){
      const row=node.querySelector("#listBaseRow"), info=node.querySelector("#listBaseInfo"), clr=node.querySelector("#listBaseClear");
      row.hidden=false;
      paintBase=()=>{ const n=(l.template||[]).length, td=draft.kind==="todo";
        info.textContent=n?`Contiene ${n} ${n===1?"voce":"voci"}: nella lista tocca “⭐ Lista base” per rimettere quelle che mancano.`
          :(td?"Salva le cose che ritornano.":"Salva quello che compri sempre.");
        clr.hidden=!n; };
      node.querySelector("#listBaseSave").addEventListener("click",()=>{ const t=[...new Set(l.items.map(i=>`${i.qty>1&&!isTodoList(l)?i.qty+" ":""}${i.text}`))]; if(!t.length){ showToast("La lista è vuota: aggiungi prima qualcosa"); return; } l.template=t; persist(); paintBase(); showToast("Lista base salvata"); });
      clr.addEventListener("click",()=>{ l.template=[]; persist(); paintBase(); });
    }
    paintKind();
    const del=node.querySelector("#deleteListBtn");
    if(l){
      del.hidden=false;
      del.addEventListener("click",()=>confirmDeleteList(l.id,close));
    }
    node.querySelector("#saveListBtn").addEventListener("click",()=>{
      const name=nameInput.value.trim();
      if(!name){ showToast("Inserisci il nome della lista"); nameInput.focus(); return; }
      const kind=draft.kind, restockOnExit=kind==="shopping";
      if(l){ const was=listKind(l); Object.assign(l,{name,emoji:draft.emoji,groupId:draft.groupId,kind,restockOnExit}); persist(); renderAll(); close(); showToast(was!==kind?`Lista aggiornata: ora è ${LIST_KINDS[kind].label}`:"Lista aggiornata"); }
      else{ const nl={id:uid(),name,emoji:draft.emoji,groupId:draft.groupId,items:[],kind,restockOnExit,sortMode:"aisle",template:[],history:{}}; state.lists.push(nl); persist(); renderAll(); close(); openListDetail(nl.id); }
    });
  });
}
function renderCoupleGroups(){
  /* 1.59.0 — una riga per gruppo con la sua frase ("Ilaria ti deve 47,62 €") e in fondo il totale, che è quello in alto */
  const box=document.getElementById("coupleGroups");
  if(!box) return;
  const H=balancesHidden, m=v=>H?"••••":fmt(v), esc=escapeHtml;
  const dir=new Set();
  const rows=state.groups.map(g=>{
    const bal=groupBalance(g.id), sp=coupleMonthStats(null,null,g.id), spent=sp.paid.a+sp.paid.b+sp.paid.joint, o=oweInfo(bal);
    if(!o.even) dir.add(o.debtor);
    return `<button type="button" class="ndg-row${o.even?" even":""}" data-group="${esc(String(g.id))}">
      <span class="ndg-ic" aria-hidden="true">${emojiIconHtml(g.emoji)}</span>
      <span class="ndg-main"><b>${esc(g.name)}</b><small>${m(spent)} spesi</small></span>
      <span class="ndg-owe nd-tone-${o.tone}">${o.even?"<em>in pari</em>":`<small>${esc(o.label)}</small><strong>${esc(o.amt)}</strong>`}</span>
      <span class="chev" aria-hidden="true">›</span></button>`;
  }).join("");
  const t=oweInfo(coupleBalance());
  box.innerHTML=`<div class="ndg-list">${rows}</div>
    <div class="ndg-total"><span>In tutto</span><span class="ndg-owe nd-tone-${t.tone}">${t.even?"<em>Siete in pari</em>":`<small>${esc(t.label)}</small><strong>${esc(t.amt)}</strong>`}</span></div>
    ${dir.size>1?`<p class="field-hint ndg-note">I gruppi si compensano: quello che uno deve in un gruppo si toglie da quello che l'altro deve in un altro. Il totale è la cifra in alto.</p>`:""}`;
  box.querySelectorAll("[data-group]").forEach(b=>b.addEventListener("click",()=>{ const g=state.groups.find(x=>String(x.id)===b.dataset.group); if(g) openGroupDetail(g.id); }));
}
/* 1.59.0 — Saldi › Da dove viene: le spese divise e i rimborsi più recenti, con quanto ha spostato il saldo ciascuno */
let ndWhyLimit=8;
function ndWhyRowHtml(t){
  const esc=escapeHtml, cats=categoriesById(), e=txEffect(t), isT=t.type==="transfer";
  const cat=isT?{emoji:"🤝",color:"#E8A33D"}:(cats[t.categoryId]||{emoji:"❔",color:"#999"});
  const owner=accOwner(t.accountId);
  const title=isT?"Rimborso":(t.name||t.note||cat.name||"Spesa");
  const d=t.date.split("-"), when=`${Number(d[2])} ${(MESI[Number(d[1])-1]||"").slice(0,3).toLowerCase()}`;
  const meta=isT?[when,t.settleAlloc?"tutti i gruppi":groupLabel(groupOf(t))]
    :[`${balancesHidden?"••••":fmt(t.amount)} ${t.type==="income"?"ricevuti":"pagati"} da ${whoName(owner,{obj:true})}`,splitWords(t)];
  return `<button type="button" class="ndw-row" data-tx="${esc(String(t.id))}">
    <span class="ndw-ic" style="--c:${safeColor(cat.color)}" aria-hidden="true">${emojiIconHtml(cat.emoji)}</span>
    <span class="ndw-main"><b>${esc(title)}<i class="ndw-date">${esc(when)}</i></b><small>${meta.map(esc).join(" · ")}</small></span>
    <span class="ndw-eff nd-tone-${e?e.tone:"even"}"><small>${esc(e?e.label:"")}</small><strong>${esc(e?e.amt:"")}</strong></span></button>`;
}
function renderCoupleWhy(){
  const box=document.getElementById("coupleSharedTx"); if(!box) return;
  const today=todayISO();
  const list=state.transactions.filter(t=>t.date<=today&&!t.planned&&Math.abs(txDebt(t))>=0.005)
    .sort((a,b)=>b.date.localeCompare(a.date)||String(b.id).localeCompare(String(a.id)));
  box.innerHTML=list.slice(0,ndWhyLimit).map(ndWhyRowHtml).join("");
  box.querySelectorAll("[data-tx]").forEach(b=>b.addEventListener("click",()=>openTxDetail(b.dataset.tx)));
  const more=document.getElementById("coupleSharedMore");
  if(more){ more.hidden=list.length<=ndWhyLimit; more.textContent=`Mostra altri (${list.length-ndWhyLimit})`; }
  const empty=document.getElementById("coupleSharedEmpty"); if(empty) empty.hidden=list.length>0;
  const sum=document.getElementById("accDiviseSum"); if(sum) sum.textContent=`${list.length} ${list.length===1?"movimento":"movimenti"} che contano nel saldo`;
}
document.getElementById("coupleSharedMore")?.addEventListener("click",()=>{ ndWhyLimit+=15; renderCoupleWhy(); });
/* ---------------- Noi Due 1.6.0 — Spese fisse (le ricorrenti di Bilancio, per la coppia) ---------------- */
const FREQ_PER_MONTH={weekly:52/12,monthly:1,bimonthly:1/2,quarterly:1/3,semiannual:1/6,yearly:1/12};
function fixedNextDate(r){
  const today=todayISO();
  let d=r.nextDate||r.startDate||today;
  return d;
}
function renderFixedExpenses(){
  const box=document.getElementById("fixedList");
  if(!box) return;
  const list=state.recurring.filter(r=>r.type!=="income").slice().sort((a,b)=>(a.active===false)-(b.active===false)||fixedNextDate(a).localeCompare(fixedNextDate(b)));
  box.innerHTML="";
  document.getElementById("fixedEmpty").hidden=list.length>0;
  const monthly=list.filter(r=>r.active!==false).reduce((s,r)=>s+r.amount*(FREQ_PER_MONTH[r.freq]||1),0);
  const tot=document.getElementById("fixedTotal");
  tot.textContent=list.length?`Circa ${balancesHidden?"••••":fmt(monthly)} al mese in tutto`:"";
  tot.hidden=!list.length;
  const cats=categoriesById(), mesiBrevi=["gen","feb","mar","apr","mag","giu","lug","ago","set","ott","nov","dic"];
  list.forEach(r=>{
    const c=cats[r.categoryId]||{emoji:"🔁"};
    const owner=accOwner(r.accountId);
    const next=fixedNextDate(r), [y,m,d]=next.split("-").map(Number);
    const g=groupsById()[r.groupId];
    const split=splitLabel({...r,type:"expense"});
    const card=document.createElement("button");
    card.type="button"; card.className="group-card fixed-card"+(r.active===false?" paused":"");
    card.innerHTML=`<span class="mv-ic">${emojiIconHtml(c.emoji||"🔁")}</span>
      <span class="group-card-text"><strong>${escapeHtml(r.name||c.name||"Spesa fissa")}</strong>
        <span>${r.active===false?"In pausa":`${FREQ_LABEL[r.freq]||"Ogni mese"} · prossima ${d} ${mesiBrevi[m-1]}`}</span>
        <span>Paga ${escapeHtml(owner==="joint"?"la cassa comune":personName(owner))}${g?` · ${escapeHtml(g.emoji)} ${escapeHtml(split)}`:""}</span></span>
      <span class="group-card-amt">${balancesHidden?"••••":fmt(r.amount)}</span><span class="chev" aria-hidden="true">›</span>`;
    card.addEventListener("click",e=>{ if(card._skipClick) return; openRecurringForm(r.id); });
    // v1.31.0 — tieni premuto: Paga ora la prossima rata, Modifica, Elimina
    const due=recurringNextDue(r);
    enableLongPressActions(card,{title:r.name||c.name||"Spesa fissa",
      onPayNow:due?()=>payRecurringNow(r.id):null,payLabel:due?`Paga ora la rata del ${due.split("-").reverse().slice(0,2).join("/")}`:"",
      onEdit:()=>openRecurringForm(r.id),
      onDelete:async()=>{ if(!await askConfirm(`Eliminare la spesa fissa “${r.name||"spesa fissa"}”?`,{ok:"Elimina",danger:true})) return; moveToTrash("recurring",r); const del=state.trash[0]?.id; removeRecurring(r.id); persist(); renderAll(); if(del) showUndo("Spesa fissa eliminata",del); }});
    box.appendChild(card);
  });
}
document.getElementById("addFixedBtn")?.addEventListener("click",()=>openRecurringForm());
var groupDetailRefresh=null;
function openGroupDetail(gid){
  openSheet("tpl-group-detail",(node,close)=>{
    function paint(){
      if(!node.isConnected){ groupDetailRefresh=null; return; }
      const g=groupsById()[gid];
      if(!g){ groupDetailRefresh=null; close(); return; }
      const bal=groupBalance(gid);
      node.querySelector("#groupDetailTitle").textContent=`${g.emoji} ${g.name}`;
      const hero=node.querySelector("#groupDetailHero");
      hero.style.setProperty("--ca",personColor("a")); hero.style.setProperty("--cb",personColor("b")); hero.style.setProperty("--gc",safeColor(g.color));
      const amt=node.querySelector("#groupDetailAmount");
      if(Math.abs(bal)<0.005){ node.querySelector("#groupDetailWho").textContent="Siete in pari"; amt.textContent=balancesHidden?"••••":fmt(0); amt.style.color="var(--ink)"; }
      else{ const d=bal>0?"b":"a"; node.querySelector("#groupDetailWho").textContent=`${personName(d)} deve a ${personName(otherPerson(d))}`; amt.textContent=balancesHidden?"••••":fmt(Math.abs(bal)); amt.style.color=personColor(otherPerson(d)); }
      node.querySelector("#groupDetailNameA").textContent=personName("a");
      node.querySelector("#groupDetailNameB").textContent=personName("b");
      const spentAll=state.transactions.filter(t=>t.type==="expense"&&!t.isBalanceAdjustment&&groupOf(t)===gid).reduce((s,t)=>s+t.amount,0);
      const shift=Math.max(-40,Math.min(40,bal/Math.max(spentAll*0.15,50)*40));
      node.querySelector("#groupDetailKnot").style.left=(50-shift)+"%";
      const st=coupleMonthStats(null,null,gid), show=v=>balancesHidden?"••••":fmt(v);
      node.querySelector("#gdPaidALabel").textContent=personName("a");
      node.querySelector("#gdPaidBLabel").textContent=personName("b");
      node.querySelector("#gdPaidA").textContent=show(st.paid.a);
      node.querySelector("#gdPaidB").textContent=show(st.paid.b);
      node.querySelector("#gdPaidJoint").textContent=show(st.paid.joint);
      node.querySelector("#gdMonth").textContent="Pagato da ciascuno in questo gruppo, da sempre";
      const list=state.transactions.filter(t=>!t.isBalanceAdjustment && (t.type!=="transfer" ? groupOf(t)===gid : (isCoupleSettle(t) && Math.abs(txDebtIn(t,gid))>=0.005)))
        .sort((a,b)=>b.date.localeCompare(a.date)||String(b.id).localeCompare(String(a.id))).slice(0,150);
      renderTxRowsByMonth(node.querySelector("#groupDetailTx"),list);
      node.querySelector("#groupDetailEmpty").hidden=list.length>0;
    }
    groupDetailRefresh=paint;
    node.querySelector("#groupSettleBtn").addEventListener("click",()=>{close();openSettleForm(gid);});
    node.querySelector("#groupEditBtn").addEventListener("click",()=>{close();openGroupForm(gid);});
    paint();
  });
}
function openGroupForm(gid=null){
  const g=gid?state.groups.find(x=>x.id===gid):null;
  openSheet("tpl-group-form",(node,close)=>{
    const draft={name:g?.name||"",emoji:g?.emoji||"👥",color:g?.color||PALETTE[(state.groups.length*3)%PALETTE.length],defaultSplit:g?.defaultSplit||"half"};
    node.querySelector("#groupFormTitle").textContent=g?"Modifica gruppo":"Nuovo gruppo";
    const nameInput=node.querySelector("#groupNameInput"); nameInput.value=draft.name;
    buildEmojiField(node.querySelector("#groupEmojiRow"),draft.emoji,v=>{draft.emoji=v;});
    const colorRow=node.querySelector("#groupColorRow");
    const paintColors=()=>{ colorRow.innerHTML=""; PALETTE.forEach(c=>{ const sw=document.createElement("button"); sw.type="button"; sw.className="color-swatch"+(c.toLowerCase()===draft.color.toLowerCase()?" active":""); sw.style.background=c; sw.setAttribute("aria-label","Colore "+c); sw.addEventListener("click",()=>{draft.color=c;paintColors();}); colorRow.appendChild(sw); }); };
    paintColors();
    const toggle=node.querySelector("#groupDefaultSplit");
    const paintSplit=()=>toggle.querySelectorAll(".type-opt").forEach(b=>b.classList.toggle("active",b.dataset.split===draft.defaultSplit));
    toggle.querySelectorAll(".type-opt").forEach(b=>b.addEventListener("click",()=>{draft.defaultSplit=b.dataset.split;paintSplit();}));
    paintSplit();
    const del=node.querySelector("#deleteGroupBtn");
    if(g && state.groups.length>1){
      del.hidden=false;
      del.addEventListener("click",async()=>{
        const target=state.groups.find(x=>x.id!==g.id);
        const used=state.transactions.some(t=>groupOf(t)===g.id||t.settleAlloc?.[g.id]!=null)||state.recurring.some(r=>r.groupId===g.id)||state.planned.some(p=>p.groupId===g.id);
        if(!await askConfirm(used?`Eliminare il gruppo "${g.name}"? I suoi movimenti passano a "${target.name}".`:`Eliminare il gruppo "${g.name}"?`,{ok:"Elimina",danger:true})) return;
        [...state.transactions,...state.recurring,...state.planned,...state.lists].forEach(t=>{ if(t.groupId===g.id) t.groupId=target.id; });
        state.transactions.forEach(t=>{ if(t.settleAlloc&&t.settleAlloc[g.id]!=null){ t.settleAlloc[target.id]=Math.round(((t.settleAlloc[target.id]||0)+t.settleAlloc[g.id])*100)/100; delete t.settleAlloc[g.id]; } });
        markDeleted(g.id);
        state.groups=state.groups.filter(x=>x.id!==g.id);
        if(state.couple.lastGroupId===g.id) state.couple.lastGroupId=null;
        persist(); renderAll(); close(); showToast("Gruppo eliminato");
      });
    }
    node.querySelector("#saveGroupBtn").addEventListener("click",()=>{
      const name=nameInput.value.trim();
      if(!name){showToast("Inserisci il nome del gruppo");nameInput.focus();return;}
      if(g) Object.assign(g,{name,emoji:draft.emoji,color:draft.color,defaultSplit:draft.defaultSplit});
      else state.groups.push({id:uid(),name,emoji:draft.emoji,color:draft.color,defaultSplit:draft.defaultSplit});
      persist(); renderAll(); close(); showToast(g?"Gruppo aggiornato":"Gruppo creato");
    });
  });
}
/* Rimborso: per un solo gruppo oppure per il totale. Il rimborso del totale viene ripartito
   tra i gruppi (settleAlloc) in modo che, se salda tutto, ogni gruppo torni in pari. */
function settleScopeBalance(scope){ return scope==="all" ? coupleBalance() : groupBalance(scope); }
function allocateTotalSettle(effect){
  const total=coupleBalance(), alloc={};
  if(Math.abs(total)<0.005) return null;
  const k=effect/total; // negativo: ogni gruppo si riduce nella stessa proporzione
  state.groups.forEach(g=>{ const v=Math.round(groupBalance(g.id)*k*100)/100; if(Math.abs(v)>=0.005) alloc[g.id]=v; });
  const t={settleAlloc:alloc}; const keys=Object.keys(alloc);
  if(!keys.length) return null;
  const diff=Math.round((effect-keys.reduce((s,x)=>s+alloc[x],0))*100)/100;
  if(diff){ const big=keys.reduce((m,x)=>Math.abs(alloc[x])>Math.abs(alloc[m])?x:m,keys[0]); alloc[big]=Math.round((alloc[big]+diff)*100)/100; }
  return t.settleAlloc;
}
function openSettleForm(scope="all"){
  if(scope!=="all" && !state.groups.some(g=>g.id===scope)) scope="all";
  let bal=settleScopeBalance(scope);
  let from=bal<0?"a":"b";
  let fromAcc=null, toAcc=null;
  openSheet("tpl-settle",(node,close)=>{
    const amountInput=node.querySelector("#settleAmountInput"), dateInput=node.querySelector("#settleDateInput"), noteInput=node.querySelector("#settleNoteInput");
    const dir=node.querySelector("#settleDirToggle"), hint=node.querySelector("#settleHint"), scopeChips=node.querySelector("#settleScopeChips");
    const fromChips=node.querySelector("#settleFromChips"), toChips=node.querySelector("#settleToChips");
    dateInput.value=todayISO(); dateInput.max=todayISO();
    const setAmount=()=>{ amountInput.value=Math.abs(bal)>=0.005?(Math.round(Math.abs(bal)*100)/100).toFixed(2).replace(".",","):""; amountInput.dispatchEvent(new Event("input")); };
    autoGrowAmountInput(amountInput); setAmount();
    function chipsFor(container,owner,getSel,setSel){
      container.innerHTML="";
      const list=state.accounts.filter(a=>a.owner===owner);
      if(!list.length){ container.innerHTML=`<p class="field-hint">Nessun conto di ${escapeHtml(personName(owner))}: aggiungilo in Conti.</p>`; setSel(null); return; }
      if(!list.some(a=>a.id===getSel())) setSel(list[0].id);
      list.forEach(a=>{
        const chip=document.createElement("button"); chip.type="button";
        chip.className="chip"+(getSel()===a.id?" active":"");
        chip.innerHTML=`<span class="em">●</span>${escapeHtml(a.name)}`; chip.querySelector(".em").style.color=safeColor(a.color);
        chip.addEventListener("click",()=>{setSel(a.id);render();});
        container.appendChild(chip);
      });
    }
    function scopeLabel(k){
      const v=settleScopeBalance(k);
      const name=k==="all"?"Tutti i gruppi":groupLabel(k);
      return `${escapeHtml(name)}<span class="scope-amt">${Math.abs(v)<0.005?"in pari":fmt(Math.abs(v))}</span>`;
    }
    function render(){
      scopeChips.innerHTML=["all",...state.groups.map(g=>g.id)].map(k=>`<button type="button" class="chip${k===scope?" active":""}" data-scope="${escapeHtml(k)}">${scopeLabel(k)}</button>`).join("");
      scopeChips.querySelectorAll("[data-scope]").forEach(b=>b.addEventListener("click",()=>{scope=b.dataset.scope;bal=settleScopeBalance(scope);if(Math.abs(bal)>=0.005) from=bal<0?"a":"b";setAmount();render();}));
      // Per il totale la direzione è quella del debito complessivo.
      const forced=scope==="all" && Math.abs(bal)>=0.005;
      dir.hidden=forced;
      if(forced) from=bal<0?"a":"b";
      const to=otherPerson(from);
      dir.querySelectorAll(".type-opt").forEach(b=>{const k=b.dataset.dir;b.textContent=`${personName(k)} → ${personName(otherPerson(k))}`;b.classList.toggle("active",k===from);});
      node.querySelector("#settleFromLabel").textContent=`Dal conto di ${personName(from)}`;
      node.querySelector("#settleToLabel").textContent=`Al conto di ${personName(to)}`;
      chipsFor(fromChips,from,()=>fromAcc,v=>{fromAcc=v;});
      chipsFor(toChips,to,()=>toAcc,v=>{toAcc=v;});
      const amt=parseAmount(amountInput.value);
      if(scope==="all" && Math.abs(bal)<0.005){ hint.textContent="Il totale è in pari: se un gruppo è aperto, saldalo scegliendolo qui sopra."; return; }
      const after=Math.round((bal+(from==="a"?amt:-amt))*100)/100;
      const where=scope==="all"?"in totale":`in ${groupLabel(scope)}`;
      hint.textContent=amt>0?`Dopo il rimborso, ${where}: ${Math.abs(after)<0.005?"siete in pari":debtSentence(after)}.`:`${debtSentence(bal)} ${where}.`;
    }
    dir.querySelectorAll(".type-opt").forEach(b=>b.addEventListener("click",()=>{from=b.dataset.dir;fromAcc=null;toAcc=null;render();}));
    { const cb=document.createElement("button"); cb.type="button"; cb.className="pill-btn settle-iban"; cb.textContent="📋 Copia IBAN e importo per il bonifico"; hint.after(cb); /* 1.54.0 — NF6 */
      cb.addEventListener("click",()=>{ const to=otherPerson(from), ib=state.couple[to]&&state.couple[to].iban, amt=parseAmount(amountInput.value);
        if(!ib){ showToast(`Manca l'IBAN di ${personName(to)}: aggiungilo in Altro › La coppia`); return; }
        const txt=`Beneficiario: ${personName(to)}\nIBAN: ${ib}\nImporto: ${amt>0?fmt(amt):""}\nCausale: Rimborso Noi Due`;
        try{ navigator.clipboard.writeText(txt).then(()=>showToast("📋 Copiati IBAN, importo e causale: incollali nell'app della banca"),()=>showToast("Non riesco a copiare")); }catch(e){ showToast("Non riesco a copiare"); } }); }
    amountInput.addEventListener("input",()=>{ if(scopeChips.childElementCount) render(); });
    render();
    node.querySelector("#saveSettleBtn").addEventListener("click",()=>{
      const amount=parseAmount(amountInput.value);
      const missing=[]; if(amount<=0) missing.push("importo"); if(!fromAcc) missing.push(`conto di ${personName(from)}`); if(!toAcc) missing.push(`conto di ${personName(otherPerson(from))}`);
      if(missing.length){showToast("Inserisci: "+missing.join(", "));return;}
      if(dateInput.value>todayISO()){showToast("Il rimborso non può avere una data futura");return;}
      const tx={id:uid(),date:dateInput.value||todayISO(),amount,type:"transfer",name:transferName(fromAcc,toAcc),categoryId:null,accountId:fromAcc,toAccountId:toAcc,note:noteInput.value.trim(),settle:true,split:null,groupId:null};
      if(scope==="all"){
        const alloc=allocateTotalSettle(txDebt(tx));
        if(!alloc){showToast("Il totale è in pari: scegli il gruppo da saldare");return;}
        tx.settleAlloc=alloc;
      } else tx.groupId=scope;
      state.transactions.push(tx);
      persist(); renderAll(); close();
      showToast(`Rimborso registrato · ${balanceLine()}`);
    });
  });
}
function openCoupleForm(welcome=false){
  openSheet("tpl-couple-form",(node,close)=>{
    if(welcome){
      node.querySelector(".sheet-head h3").textContent="Benvenuti in Noi Due 👋";
      const note=document.createElement("p"); note.className="sheet-note nd-welcome";
      note.textContent="I vostri nomi e un colore.";
      node.querySelector(".sheet-head").after(note);
    }
    const draft={a:{...state.couple.a},b:{...state.couple.b},defaultSplit:state.couple.defaultSplit};
    const nameA=node.querySelector("#coupleNameAInput"), nameB=node.querySelector("#coupleNameBInput");
    nameA.value=/^Persona 1$/.test(draft.a.name)?"":draft.a.name;
    nameB.value=/^Persona 2$/.test(draft.b.name)?"":draft.b.name;
    const ibA=node.querySelector("#coupleIbanAInput"), ibB=node.querySelector("#coupleIbanBInput"); /* 1.54.0 — NF6 */
    if(ibA){ ibA.value=draft.a.iban||""; ibA.placeholder=`IBAN di ${draft.a.name}`; } if(ibB){ ibB.value=draft.b.iban||""; ibB.placeholder=`IBAN di ${draft.b.name}`; }
    function colors(rowId,k){
      const row=node.querySelector(rowId); row.innerHTML="";
      PALETTE.forEach(color=>{
        const sw=document.createElement("button"); sw.type="button";
        sw.className="color-swatch"+(color.toLowerCase()===draft[k].color.toLowerCase()?" active":"");
        sw.style.background=color; sw.setAttribute("aria-label","Colore "+color);
        sw.addEventListener("click",()=>{draft[k].color=color;colors(rowId,k);});
        row.appendChild(sw);
      });
    }
    colors("#coupleColorARow","a"); colors("#coupleColorBRow","b");
    const toggle=node.querySelector("#coupleDefaultSplit");
    const paint=()=>toggle.querySelectorAll(".type-opt").forEach(b=>b.classList.toggle("active",b.dataset.split===draft.defaultSplit));
    toggle.querySelectorAll(".type-opt").forEach(b=>b.addEventListener("click",()=>{draft.defaultSplit=b.dataset.split;paint();}));
    paint();
    node.querySelector("#saveCoupleBtn").addEventListener("click",()=>{
      const oldA=state.couple.a.name, oldB=state.couple.b.name;
      draft.a.name=nameA.value.trim()||"Persona 1";
      draft.b.name=nameB.value.trim()||"Persona 2";
      { const cl=v=>String(v||"").replace(/\s+/g,"").toUpperCase(), okI=v=>!v||/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(v); const a=cl(ibA&&ibA.value), b=cl(ibB&&ibB.value);
        if(!okI(a)||!okI(b)){ showToast("IBAN non valido: controlla le lettere e i numeri"); return; } if(a) draft.a.iban=a; else delete draft.a.iban; if(b) draft.b.iban=b; else delete draft.b.iban; }
      // Rinomina i conti creati di serie ("Carta Persona 1") con il nuovo nome.
      state.accounts.forEach(acc=>{
        if(acc.owner==="a" && acc.name===`Carta ${oldA}`) acc.name=`Carta ${draft.a.name}`;
        if(acc.owner==="b" && acc.name===`Carta ${oldB}`) acc.name=`Carta ${draft.b.name}`;
      });
      state.couple={...state.couple,...draft,onboarded:true};
      sanitizeCouple(state);
      persist(); renderAll(); close();
      showToast("Coppia aggiornata");
    });
  });
}
document.getElementById("homeCoupleStrip")?.addEventListener("click",()=>switchView("coppia"));
document.getElementById("settleBtn")?.addEventListener("click",()=>openSettleForm("all"));
document.getElementById("addGroupBtn")?.addEventListener("click",()=>openGroupForm());
document.getElementById("addListBtn")?.addEventListener("click",()=>openListForm());
document.getElementById("listsTrashBtn")?.addEventListener("click",()=>openListTrash(null));
/* v1.19.0 — Cestino: di una lista (dal dettaglio) o comune a tutte (dalla pagina Liste). Ogni voce ha data e
   ora di eliminazione; ↩︎ la rimette nella sua lista. */
function openListTrash(listId,onChange){
  openSheet("tpl-list-trash",(node,close)=>{
    const box=node.querySelector("#listTrashBox"), emptyBtn=node.querySelector("#listTrashEmpty");
    function entries(){
      const ls=listId?state.lists.filter(l=>l.id===listId):state.lists;
      return ls.flatMap(l=>(l.trash||[]).map(e=>({e,l}))).sort((a,b)=>b.e.deletedAt.localeCompare(a.e.deletedAt));
    }
    function paint(){
      const l=listId&&state.lists.find(x=>x.id===listId);
      node.querySelector("#listTrashTitle").textContent=l?`🗑 Cestino · ${l.emoji} ${l.name}`:"🗑 Cestino delle liste";
      const all=entries();
      emptyBtn.hidden=!all.length;
      if(!all.length){ box.innerHTML=`<p class="empty-hint">Il cestino è vuoto.</p>`; return; }
      let last="", html="";
      all.forEach(({e,l},i)=>{
        const h=dayHeading(e.deletedAt); if(h!==last){ html+=`<p class="lt-day">${escapeHtml(h)}</p>`; last=h; }
        html+=`<div class="lt-row"><span class="lt-em" aria-hidden="true">${emojiIconHtml(aisleInfo(e.aisle||guessAisle(e.text)).emoji)}</span><span class="lt-tx"><b>${e.qty>1?e.qty+"× ":""}${escapeHtml(e.text)}</b><small>🗑 ${escapeHtml(whenLabel(e.deletedAt))}${listId?"":` · ${escapeHtml(l.emoji+" "+l.name)}`}${e.by?` · ${escapeHtml(personName(e.by))}`:""}</small></span><button type="button" class="lt-restore" data-i="${i}" aria-label="Rimetti ${escapeHtml(e.text)} nella lista">↩︎</button></div>`;
      });
      box.innerHTML=html;
      box.querySelectorAll("[data-i]").forEach(b=>b.addEventListener("click",()=>{ const {e,l}=all[Number(b.dataset.i)]; restoreTrashEntry(l,e.id); persist(); renderAll(); paint(); onChange&&onChange(); showToast(`↩︎ “${e.text}” di nuovo in ${l.name}`); }));
    }
    emptyBtn.addEventListener("click",()=>{
      const n=entries().length; if(!n) return;
      if(!confirm(`Eliminare definitivamente ${n} ${n===1?"prodotto":"prodotti"} dal cestino?`)) return;
      (listId?state.lists.filter(l=>l.id===listId):state.lists).forEach(l=>{ markDeleted((l.trash||[]).map(e=>e.id)); l.trash=[]; });
      persist(); renderAll(); paint(); onChange&&onChange();
    });
    paint();
  });
}
document.getElementById("openCoupleSettingsBtn")?.addEventListener("click",()=>openCoupleForm());
// Pulsanti "i": spiegazioni a richiesta invece di testi sempre visibili.
document.addEventListener("click",e=>{ const b=e.target.closest("[data-nd-info]"); if(!b) return; e.preventDefault(); e.stopPropagation(); openChartInfo(b.dataset.ndInfo); },true);
document.getElementById("editCoupleBtn")?.addEventListener("click",openCoupleForm);
document.getElementById("toggleCoupleBalance")?.addEventListener("click",toggleBalances);

/* ---------------- Noi Due 1.3.0 — Prodotti: codice a barre, foto, ricerca online ---------------- */
function markDeleted(...ids){
  if(!state.deleted||typeof state.deleted!=="object") state.deleted={};
  const d=todayISO(), at=new Date().toISOString();
  ids.flat().forEach(id=>{ if(!id) return; id=String(id); state.deleted[id]=d;
    // v1.50.0 — eliminato di nuovo dopo un ripristino: il ripristino non vale più
    if(state.restored && state.restored[id] && state.restored[id][0]!=="-") state.restored[id]="-"+at; });
}
/* v1.50.0 — "Annulla" dopo un'eliminazione: togliere il segno solo su questo telefono non bastava, perché
   nell'unione i segni dei due telefoni si sommano. "restored" (id → data e ora) vince sul segno di
   eliminazione se è dello stesso giorno o successivo. I telefoni con la versione precedente lo ignorano. */
function unmarkDeleted(...ids){
  if(!state.restored||typeof state.restored!=="object") state.restored={};
  const at=new Date().toISOString();
  ids.flat().forEach(id=>{ if(!id) return; id=String(id); if(state.deleted) delete state.deleted[id]; state.restored[id]=at; });
}
const PRODUCT_DBS=[
  ["world.openfoodfacts.org","Open Food Facts"],
  ["world.openbeautyfacts.org","Open Beauty Facts"],
  ["world.openproductsfacts.org","Open Products Facts"],
  ["world.openpetfoodfacts.org","Open Pet Food Facts"],
];
function cleanCode(v){ return String(v||"").replace(/[^0-9A-Za-z-]/g,"").slice(0,32); }
async function lookupProduct(code){
  code=cleanCode(code);
  if(!code) return null;
  for(const [host,label] of PRODUCT_DBS){
    try{
      const r=await fetch(`https://${host}/api/v2/product/${encodeURIComponent(code)}.json?fields=code,product_name,product_name_it,generic_name_it,brands,quantity,image_front_small_url,image_front_url`);
      if(!r.ok) continue;
      const j=await r.json();
      if(j.status===1 && j.product){
        const p=j.product;
        const name=String(p.product_name_it||p.product_name||p.generic_name_it||"").trim();
        const brand=String(p.brands||"").split(",")[0].trim();
        if(!name && !brand) continue;
        return {code,name,brand,quantity:String(p.quantity||"").trim(),image:String(p.image_front_small_url||p.image_front_url||""),url:`https://${host}/product/${code}`,source:label};
      }
    }catch(e){ /* rete assente o database non raggiungibile: prova il successivo */ }
  }
  return null;
}
function productTitle(p){
  let t=p.name||"";
  if(p.brand && !t.toLowerCase().includes(p.brand.toLowerCase())) t=t?`${t} – ${p.brand}`:p.brand;
  if(p.quantity) t+=` (${p.quantity})`;
  return t.trim().slice(0,120);
}
function productLinksHtml({name="",code="",url=""}){
  const q=encodeURIComponent((name||code||"").trim());
  if(!q && !url) return "";
  const a=(href,label)=>`<a class="pill-btn item-link" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  return [url?a(url,"Scheda prodotto ↗"):"", q?a(`https://www.google.com/search?q=${q}`,"Cerca su Google ↗"):"", q?a(`https://www.google.com/search?tbm=shop&q=${q}`,"Confronta prezzi ↗"):"", q?a(`https://www.amazon.it/s?k=${q}`,"Amazon ↗"):""].join("");
}
function compressPhoto(file,max=480,quality=0.72){
  return new Promise((resolve,reject)=>{
    const img=new Image(), url=URL.createObjectURL(file);
    img.onload=()=>{
      const s=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));
      const c=document.createElement("canvas"); c.width=Math.round(img.naturalWidth*s); c.height=Math.round(img.naturalHeight*s);
      c.getContext("2d").drawImage(img,0,0,c.width,c.height);
      URL.revokeObjectURL(url); resolve(c.toDataURL("image/jpeg",quality));
    };
    img.onerror=()=>{ URL.revokeObjectURL(url); reject(new Error("immagine non leggibile")); };
    img.src=url;
  });
}
/* Lettura dei codici: BarcodeDetector se il telefono lo offre, altrimenti la libreria ZXing
   caricata solo quando serve (richiede internet, come la ricerca del prodotto). */
const BARCODE_FORMATS=["ean_13","ean_8","upc_a","upc_e","code_128","code_39","itf"];
let zxingPromise=null;
function loadZXing(){
  if(window.ZXing) return Promise.resolve(window.ZXing);
  if(!zxingPromise) zxingPromise=new Promise((resolve,reject)=>{
    const s=document.createElement("script");
    s.src="https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js";
    s.async=true;
    s.onload=()=>window.ZXing?resolve(window.ZXing):reject(new Error("zxing"));
    s.onerror=()=>{ zxingPromise=null; reject(new Error("zxing")); };
    document.head.appendChild(s);
  });
  return zxingPromise;
}
async function nativeDetector(){
  try{
    if(!("BarcodeDetector" in window)) return null;
    const supported=await window.BarcodeDetector.getSupportedFormats();
    const formats=BARCODE_FORMATS.filter(f=>supported.includes(f));
    return formats.length?new window.BarcodeDetector({formats}):null;
  }catch(e){ return null; }
}
function zxingReader(Z){
  const hints=new Map();
  hints.set(Z.DecodeHintType.POSSIBLE_FORMATS,[Z.BarcodeFormat.EAN_13,Z.BarcodeFormat.EAN_8,Z.BarcodeFormat.UPC_A,Z.BarcodeFormat.UPC_E,Z.BarcodeFormat.CODE_128,Z.BarcodeFormat.CODE_39,Z.BarcodeFormat.ITF]);
  hints.set(Z.DecodeHintType.TRY_HARDER,true);
  return new Z.BrowserMultiFormatReader(hints);
}
async function decodeBarcodeFromFile(file){
  const det=await nativeDetector();
  if(det){
    try{ const bmp=await createImageBitmap(file); const res=await det.detect(bmp); if(res&&res[0]) return res[0].rawValue; }catch(e){}
  }
  try{
    const Z=await loadZXing(), url=URL.createObjectURL(file);
    try{ const r=await zxingReader(Z).decodeFromImageUrl(url); return r?.getText?.()||null; }
    catch(e){ return null; }
    finally{ URL.revokeObjectURL(url); }
  }catch(e){ throw new Error("lettore non disponibile"); }
}
function openProductScan(onAdd){
  openSheet("tpl-scan",(node,close)=>{
    const status=node.querySelector("#scanStatus"), result=node.querySelector("#scanResult");
    const wrap=node.querySelector("#scanVideoWrap"), video=node.querySelector("#scanVideo");
    const codeInput=node.querySelector("#scanCodeInput"), photoInput=node.querySelector("#scanPhotoInput");
    let stream=null, reader=null, loop=null, busy=false;
    function stopCamera(){
      clearInterval(loop); loop=null;
      try{ reader?.reset?.(); }catch(e){} reader=null;
      if(stream){ stream.getTracks().forEach(t=>t.stop()); stream=null; }
      video.srcObject=null; wrap.hidden=true;
    }
    const watch=setInterval(()=>{ if(!node.isConnected){ stopCamera(); clearInterval(watch); } },500);
    function showProduct(p,{photo="",code=""}={}){
      const found=!!p;
      const title=found?productTitle(p):"";
      const pic=photo||(p&&p.image)||"";
      result.innerHTML=`<div class="scan-card">
        ${pic?`<img class="scan-img" src="${escapeHtml(pic)}" alt="" referrerpolicy="no-referrer">`:""}
        <p class="scan-found">${found?`Trovato su ${escapeHtml(p.source)}`:code?`Codice ${escapeHtml(code)}: non è nei database aperti`:"Foto del prodotto"}</p>
        <div class="field-row"><label>Nome nella lista</label><input type="text" class="text-input" id="scanNameInput" maxlength="120" value="${escapeHtml(title)}" placeholder="es. Detersivo lavatrice"></div>
        <div class="field-row"><label>Prezzo stimato (facoltativo)</label><input type="text" class="text-input" id="scanPriceInput" inputmode="decimal" placeholder="€" autocomplete="off"></div>
        <div class="item-links" id="scanLinks"></div>
        <button type="button" class="gd-settle" id="scanAddBtn">＋ Aggiungi alla lista</button>
      </div>`;
      result.querySelector(".scan-img")?.addEventListener("error",e=>e.target.remove());
      const nameInput=result.querySelector("#scanNameInput");
      const links=()=>{ result.querySelector("#scanLinks").innerHTML=productLinksHtml({name:nameInput.value,code,url:p?.url||""}); };
      nameInput.addEventListener("input",links); links();
      result.querySelector("#scanAddBtn").addEventListener("click",()=>{
        const text=nameInput.value.trim()||(code?`Prodotto ${code}`:"");
        if(!text){ showToast("Scrivi il nome del prodotto"); nameInput.focus(); return; }
        const price=parseAmount(result.querySelector("#scanPriceInput").value);
        onAdd({text,price:price>0?Math.round(price*100)/100:null,code:code||p?.code||"",image:p?.image||"",url:p?.url||"",photo});
        stopCamera(); close();
      });
      if(!found) nameInput.focus();
    }
    async function handleCode(raw,{photo=""}={}){
      const code=cleanCode(raw);
      if(!code||busy) return;
      busy=true; stopCamera(); codeInput.value=code;
      status.textContent=`Codice ${code}: cerco il prodotto…`;
      if(navigator.vibrate) navigator.vibrate(40);
      const p=await lookupProduct(code);
      status.textContent=p?"Ho letto il codice a barre e trovato il prodotto. Controlla il nome e aggiungilo.":"Scrivi il nome del prodotto e aggiungilo.";
      showProduct(p,{code,photo});
      busy=false;
    }
    node.querySelector("#scanCodeBtn").addEventListener("click",()=>handleCode(codeInput.value));
    codeInput.addEventListener("keydown",e=>{ if(e.key==="Enter"){ e.preventDefault(); handleCode(codeInput.value); } });
    node.querySelector("#scanLiveBtn").addEventListener("click",async()=>{
      if(stream||reader){ stopCamera(); status.textContent="Fotocamera chiusa."; return; }
      result.innerHTML="";
      if(!navigator.mediaDevices?.getUserMedia){ status.textContent="Questo telefono non permette di inquadrare dal vivo: usa “Scatta una foto”."; return; }
      status.textContent="Apro la fotocamera…";
      const det=await nativeDetector();
      try{
        if(det){
          stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"}},audio:false});
          video.srcObject=stream; wrap.hidden=false; await video.play();
          status.textContent="Inquadra il codice a barre nel riquadro.";
          loop=setInterval(async()=>{ if(busy||video.readyState<2) return; try{ const r=await det.detect(video); if(r&&r[0]) handleCode(r[0].rawValue); }catch(e){} },250);
        }else{
          const Z=await loadZXing();
          wrap.hidden=false;
          reader=zxingReader(Z);
          await reader.decodeFromConstraints({video:{facingMode:{ideal:"environment"}}},video,(res)=>{ if(res) handleCode(res.getText()); });
          status.textContent="Inquadra il codice a barre nel riquadro.";
        }
      }catch(e){
        stopCamera();
        status.textContent=e?.name==="NotAllowedError"?"Accesso alla fotocamera negato: consentilo nelle impostazioni o usa “Scatta una foto”.":e?.message==="zxing"?"Per leggere i codici serve internet. Puoi scrivere il codice a mano.":"Fotocamera non disponibile: usa “Scatta una foto” o scrivi il codice.";
      }
    });
    node.querySelector("#scanPhotoBtn").addEventListener("click",()=>{ stopCamera(); photoInput.click(); });
    // Dalla galleria: stessa lettura della foto (codice a barre se c'è, altrimenti foto del prodotto).
    const galleryInput=node.querySelector("#scanGalleryInput");
    node.querySelector("#scanGalleryBtn").addEventListener("click",()=>{ stopCamera(); galleryInput.click(); });
    galleryInput.addEventListener("change",()=>{ const f=galleryInput.files&&galleryInput.files[0]; galleryInput.value=""; if(f) handleImageFile(f); });
    photoInput.addEventListener("change",()=>{ const f=photoInput.files&&photoInput.files[0]; photoInput.value=""; if(f) handleImageFile(f); });
    async function handleImageFile(file){
      if(!file) return;
      status.textContent="Leggo la foto…"; result.innerHTML="";
      let photo="";
      try{ photo=await compressPhoto(file); }catch(e){}
      let code=null;
      try{ code=await decodeBarcodeFromFile(file); }catch(e){ /* lettore non caricato */ }
      if(code){ handleCode(code,{photo:""}); return; }
      status.textContent="Scrivi il nome del prodotto: la foto resta sull'articolo.";
      showProduct(null,{photo});
    }
  });
}
/* ===================== v1.24.0 — Registro dei link di un prodotto =====================
   Ogni articolo può avere più link. Di ognuno restano negozio, nome del prodotto sul
   sito e prezzo, così li si confronta senza riaprirli. Il primo link che porta
   un'immagine la dà alla scheda; il nome dell'articolo non viene mai cambiato. */
function siteOf(url){
  try{ return new URL(url).hostname.replace(/^www\./,""); }catch(e){ return ""; }
}
/* Legge i link di un articolo e, la prima volta, recupera quello singolo salvato prima. */
function itemLinks(it){
  if(!Array.isArray(it.links)){
    it.links = it.url ? [{id:uid(),url:it.url,title:"",price:it.price||null,publisher:siteOf(it.url),image:it.image||"",at:new Date().toISOString()}] : [];
  }
  return it.links;
}
function linkRegistryHtml(links,{editable=true}={}){
  if(!links.length) return `<p class="link-empty">Nessun link salvato.</p>`;
  return links.map((k,i)=>`<div class="link-row" data-i="${i}">
      <span class="link-thumb">${k.image?`<img src="${escapeHtml(k.image)}" alt="" loading="lazy" referrerpolicy="no-referrer">`:"🔗"}</span>
      <span class="link-info">
        <b>${escapeHtml(k.publisher||siteOf(k.url)||"Link")}</b>
        <small>${escapeHtml(k.title||"Nome non letto dal sito")}</small>
      </span>
      <span class="link-price">${k.price?escapeHtml(fmt(k.price)):"—"}</span>
      <a class="link-open" href="${escapeHtml(k.url)}" target="_blank" rel="noopener noreferrer" aria-label="Apri su ${escapeHtml(k.publisher||"il sito")}">↗</a>
      ${editable?`<button type="button" class="link-del" data-del="${i}" aria-label="Togli questo link">✕</button>`:""}
    </div>`).join("");
}
/* Aggiunge un link all'articolo: legge i dati dal sito, non tocca il nome dell'articolo
   e usa l'immagine solo se la scheda non ne ha ancora una. */
async function addLinkToItem(it,rawUrl,{onImage=null}={}){
  const url=extractUrl(rawUrl);
  if(!url) return {ok:false,msg:"Incolla un link che inizi con https://"};
  const links=itemLinks(it);
  if(links.some(k=>k.url===url)) return {ok:false,msg:"Questo link c'è già."};
  const p=await fetchLinkPreview(url);
  const entry={id:uid(),url:(p&&p.url)||url,title:(p&&p.title)||"",price:(p&&p.price)||null,
    publisher:(p&&p.publisher)||siteOf(url),image:(p&&p.image)||"",at:new Date().toISOString()};
  links.push(entry);
  if(entry.image && onImage) onImage(entry.image);
  return {ok:true,entry,read:!!p,
    msg:p?`Salvato da ${entry.publisher||"sito"}${entry.price?` · ${fmt(entry.price)}`:" (prezzo non indicato)"}`
         :"Non riesco a leggere questo sito: il link resta salvato."};
}
/* Riepilogo dell'articolo: si apre tenendo premuto sulla riga. Solo lettura. */
function openItemSummary(listId,itemId){
  const l=state.lists.find(x=>x.id===listId), it=l?.items.find(x=>x.id===itemId);
  if(!it) return;
  openSheet("tpl-item-summary",(node,close)=>{
    const a=aisleInfo(it.aisle||guessAisle(it.text));
    node.querySelector("#isumTitle").textContent=it.text;
    const pic=photoSrc(it.photo)||it.image||itemLinks(it).find(k=>k.image)?.image||"";
    const box=node.querySelector("#isumPhoto");
    box.innerHTML=pic?`<img src="${escapeHtml(pic)}" alt="" referrerpolicy="no-referrer">`:"";
    box.hidden=!pic;
    box.querySelector("img")?.addEventListener("error",()=>{ box.hidden=true; });
    const who=it.forWhom==="a"||it.forWhom==="b"?`Solo ${personName(it.forWhom)}`:"Tutti e due";
    const TD=isTodoList(l), di=dueInfo(it.due);
    const rows=TD?[
      ["Chi lo fa",it.forWhom==="a"||it.forWhom==="b"?personName(it.forWhom):"Tutti e due"],
      ["Scadenza",di?di.full:"nessuna"],
      ["Ripeti",it.repeat?REPEATS[it.repeat]:""],
      ["Ultima volta",it.lastDone?`${whenLabel(it.lastDone)}${it.lastDoneBy?` · ${personName(it.lastDoneBy)}`:""}`:""],
      ["Stato",it.done?`✓ fatto${it.boughtAt?` · ${whenLabel(it.boughtAt)}`:""}${it.doneBy?` · ${personName(it.doneBy)}`:""}`:"da fare"],
      ["Aggiunto da",it.addedBy?personName(it.addedBy):(it.via||"")],
    ]:[
      ["Reparto",`${a.emoji} ${a.name}`],
      ["Quantità",it.size||""],
      ["Pezzi",String(it.qty||1)],
      ["Prezzo", it.price?`${fmt(it.price)}${(it.qty||1)>1?` · ${fmt(it.price*(it.qty||1))} in tutto`:""}`:"non indicato"],
      ["Per chi",who],
      ["Preferito", isFavorite(it.text)?"★ sì":"no"],
      ["Urgente", it.prio==="high"?"🔥 sì":""],
      ["Nella Spesa", listKind(l)==="shopping"?ITEM_PLACES[itemPlace(it)].slice(0,2).join(" "):""],
      ["Stato", it.done?`✓ acquistato${it.boughtAt?` · ${whenLabel(it.boughtAt)}`:""}`:"da comprare"],
      ["Aggiunto da", it.addedBy?personName(it.addedBy):(it.via||"")],
      ["Codice a barre", it.code||""],
    ];
    // v1.48.0 — righe vuote nascoste; "Link salvati" solo se ce ne sono.
    { const has=!TD&&itemLinks(it).length>0; node.querySelector(".isum-label").hidden=!has; node.querySelector("#isumLinks").hidden=!has; }
    if(TD) node.querySelector("#isumEditBtn").textContent="✎ Modifica";
    node.querySelector("#isumRows").innerHTML=rows.filter(([,v])=>v).map(([k,v])=>`<div class="isum-row"><dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd></div>`).join("");
    node.querySelector("#isumLinks").innerHTML=linkRegistryHtml(itemLinks(it),{editable:false});
    node.querySelector("#isumEditBtn").addEventListener("click",()=>{ close(); openListItem(listId,itemId); });
  });
}
function openListItem(listId,itemId){
  const l=state.lists.find(x=>x.id===listId), it=l?.items.find(x=>x.id===itemId);
  if(!it) return;
  openSheet("tpl-list-item",(node,close)=>{
    const TD=isTodoList(l); node.classList.toggle("is-todo",TD);
    const dueInput=node.querySelector("#itemDueInput"); let repSel=it.repeat||"";
    if(TD){
      node.querySelector(".add-eyebrow").textContent="Modifica cosa da fare";
      node.querySelector("#itemDueRow").hidden=false; dueInput.value=it.due||"";
      const quick=node.querySelector("#itemDueChips"), t=todayISO(), dow=new Date(t+"T12:00:00").getDay();
      const opts=[["","Nessuna"],[t,"Oggi"],[isoPlusDays(t,1),"Domani"],[isoPlusDays(t,((6-dow)+7)%7||7),"Sabato"],[isoPlusDays(t,7),"Tra 7 giorni"]];
      const paintDue=()=>{ quick.innerHTML=opts.map(([v,lbl])=>`<button type="button" class="chip${(dueInput.value||"")===v?" active":""}" data-due="${v}">${lbl}</button>`).join("");
        quick.querySelectorAll("[data-due]").forEach(b=>b.addEventListener("click",()=>{ dueInput.value=b.dataset.due; paintDue(); })); };
      dueInput.addEventListener("change",paintDue); paintDue();
      const repBox=node.querySelector("#itemRepeatChips");
      const paintRep=()=>{ repBox.innerHTML=[["","Mai"],...Object.entries(REPEATS)].map(([v,lbl])=>`<button type="button" class="chip${repSel===v?" active":""}" data-rep="${v}">${v?"🔁 ":""}${lbl}</button>`).join("");
        repBox.querySelectorAll("[data-rep]").forEach(b=>b.addEventListener("click",()=>{ repSel=b.dataset.rep; if(repSel&&!dueInput.value){ dueInput.value=todayISO(); paintDue(); } paintRep(); })); };
      paintRep();
    }
    const draft={photo:it.photo||"",image:it.image||"",url:it.url||""};
    const nameInput=node.querySelector("#itemNameInput"), priceInput=node.querySelector("#itemPriceInput"), codeInput=node.querySelector("#itemCodeInput");
    const sizeInput=node.querySelector("#itemSizeInput"); if(sizeInput){ sizeInput.value=it.size||""; const r=sizeInput.closest(".field-row"); if(r) r.hidden=TD; }
    nameInput.value=it.text; priceInput.value=it.price?it.price.toFixed(2).replace(".",","):""; codeInput.value=it.code||"";
    draft.qty=it.qty||1; draft.aisle=it.aisle||guessAisle(it.text); draft.forWhom=it.forWhom||"both";
    const qtyEl=node.querySelector("#itemQty");
    const paintQty=()=>{ qtyEl.textContent=String(draft.qty); };
    node.querySelector("#itemQtyMinus").addEventListener("click",()=>{ draft.qty=Math.max(1,draft.qty-1); paintQty(); });
    node.querySelector("#itemQtyPlus").addEventListener("click",()=>{ draft.qty=Math.min(99,draft.qty+1); paintQty(); });
    paintQty();
    /* v1.32.0 — Per chi e Reparto: due pulsanti con menu al posto delle righe di chip. */
    const picksBox=node.querySelector("#itemPicks");
    const paintPicks=()=>{
      if(TD){ picksBox.innerHTML=""; picksBox.classList.remove("pick-2"); picksBox.classList.add("pick-1");
        const w=pickButton({label:"Chi lo fa",emoji:draft.forWhom==="both"?"👫":"●",value:draft.forWhom==="both"?"Tutti e due":personName(draft.forWhom),onOpen:btn=>openPick(btn,"Chi lo fa",whoOptions(draft.forWhom),k=>{ draft.forWhom=k; paintPicks(); })});
        if(draft.forWhom!=="both") w.querySelector(".pb-em").style.color=safeColor(personColor(draft.forWhom));
        picksBox.append(w); return; }
      const a=aisleInfo(draft.aisle), who=draft.forWhom==="a"||draft.forWhom==="b"?`Solo ${personName(draft.forWhom)}`:"Tutti e due";
      picksBox.innerHTML="";
      const fBtn=pickButton({label:"Per chi",emoji:draft.forWhom==="both"?"👫":"●",value:who,onOpen:btn=>openPick(btn,"Per chi",
        [["both","Tutti e due","👫",""],["a",`Solo ${personName("a")}`,"●",personColor("a")],["b",`Solo ${personName("b")}`,"●",personColor("b")]].map(([k,l,em,c])=>({key:k,label:l,emoji:em,color:c?safeColor(c):"",active:k===draft.forWhom})),
        k=>{ draft.forWhom=k; paintPicks(); })});
      if(draft.forWhom!=="both") fBtn.querySelector(".pb-em").style.color=safeColor(personColor(draft.forWhom));
      const aBtn=pickButton({label:"Reparto",emoji:a.emoji,value:a.name,onOpen:btn=>openPick(btn,"Reparto",
        aisleKeys().map(k=>{ const x=aisleInfo(k); return {key:k,emoji:x.emoji,label:x.name,active:k===draft.aisle}; }),
        k=>{ draft.aisle=k; paintPicks(); })});
      picksBox.append(fBtn,aBtn);
    };
    paintPicks();
    /* 1.60.0 — Spesa: ricorrente / prossima volta / in generale */
    draft.place=itemPlace(it);
    { const row=node.querySelector("#itemPlaceRow"), box=node.querySelector("#itemPlaceChips");
      if(row&&box&&!TD&&listKind(l)==="shopping"){ row.hidden=false;
        const paintPlace=()=>{ box.innerHTML=Object.entries(ITEM_PLACES).map(([k,[em,lab]])=>`<button type="button" class="chip${draft.place===k?" active":""}" data-place="${k}"><span class="em">${em}</span>${lab}</button>`).join("")
          +`<p class="field-hint">${escapeHtml(ITEM_PLACES[draft.place][2])}</p>`;
          box.querySelectorAll("[data-place]").forEach(b=>b.addEventListener("click",()=>{ draft.place=b.dataset.place; paintPlace(); })); };
        paintPlace(); } }
    draft.prio=it.prio==="high";
    { const ps=node.querySelector("#itemPrioSwitch"); const pp=()=>{ ps.classList.toggle("on",draft.prio); ps.setAttribute("aria-pressed",String(draft.prio)); }; ps.addEventListener("click",()=>{ draft.prio=!draft.prio; pp(); }); pp(); }
    draft.fav=isFavorite(it.text);
    const favSw=node.querySelector("#itemFavSwitch");
    const paintFav=()=>{ favSw.classList.toggle("on",draft.fav); favSw.setAttribute("aria-pressed",String(draft.fav)); };
    favSw.addEventListener("click",()=>{ draft.fav=!draft.fav; paintFav(); });
    paintFav();
    /* v1.24.0 — Registro dei link: se ne salvano quanti si vuole, il nome non cambia mai. */
    const urlInput=node.querySelector("#itemUrlInput"), urlHint=node.querySelector("#itemUrlHint");
    const linkList=node.querySelector("#itemLinkList");
    draft.links=itemLinks(it).map(k=>({...k}));
    const paintLinks=()=>{
      linkList.innerHTML=linkRegistryHtml(draft.links,{editable:true});
      linkList.querySelectorAll("[data-del]").forEach(b=>b.addEventListener("click",e=>{
        e.preventDefault(); e.stopPropagation();
        draft.links.splice(Number(b.dataset.del),1);
        draft.url=draft.links[0]?.url||"";
        paintLinks(); paint();
      }));
    };
    let adding=false;
    async function addFromUrl(){
      if(adding) return;
      const raw=urlInput.value;
      if(!extractUrl(raw)){ urlHint.textContent="Incolla un link che inizi con https://"; return; }
      adding=true; urlHint.textContent="Leggo il sito…";
      const shadow={links:draft.links};
      const res=await addLinkToItem(shadow,raw,{onImage:img=>{ if(!draft.photo && !draft.image) draft.image=img; }});
      adding=false;
      if(!node.isConnected) return;
      urlHint.textContent=res.msg;
      if(!res.ok) return;
      if(res.entry.price && !parseAmount(priceInput.value)) priceInput.value=String(res.entry.price).replace(".",",");
      draft.url=draft.links[0]?.url||res.entry.url;
      urlInput.value="";
      paintLinks(); paint();
    }
    node.querySelector("#itemUrlFetchBtn").addEventListener("click",addFromUrl);
    urlInput.addEventListener("paste",()=>setTimeout(addFromUrl,60));
    paintLinks();
    const photoBox=node.querySelector("#itemPhoto"), links=node.querySelector("#itemLinks"), removeBtn=node.querySelector("#itemPhotoRemove");
    function paint(){
      const pic=photoSrc(draft.photo)||draft.image;
      photoBox.innerHTML=pic?`<img src="${escapeHtml(pic)}" alt="" referrerpolicy="no-referrer">`:"";
      photoBox.hidden=!pic;
      photoBox.querySelector("img")?.addEventListener("error",()=>{ photoBox.hidden=true; });
      removeBtn.hidden=!draft.photo;
      links.innerHTML=productLinksHtml({name:nameInput.value,code:codeInput.value,url:draft.links[0]?.url||draft.url});
    }
    nameInput.addEventListener("input",paint); codeInput.addEventListener("input",()=>{ draft.url=""; paint(); });
    node.querySelector("#itemLookupBtn").addEventListener("click",async()=>{
      const code=cleanCode(codeInput.value);
      if(!code){ showToast("Scrivi il codice a barre"); codeInput.focus(); return; }
      showToast("Cerco il prodotto…");
      const p=await lookupProduct(code);
      if(!p){ showToast("Prodotto non trovato nei database aperti"); return; }
      nameInput.value=productTitle(p); draft.image=p.image; draft.url=p.url; paint();
      showToast(`Trovato su ${p.source}`);
    });
    const photoInput=node.querySelector("#itemPhotoInput");
    node.querySelector("#itemPhotoBtn").addEventListener("click",()=>photoInput.click());
    const galleryInput=node.querySelector("#itemGalleryInput");
    node.querySelector("#itemGalleryBtn").addEventListener("click",()=>galleryInput.click());
    const takePhoto=async input=>{
      const file=input.files&&input.files[0]; input.value="";
      if(!file) return;
      try{ draft.photo=await compressPhoto(file); paint(); }catch(e){ showToast("Foto non leggibile"); return; }
      // Se nella foto c'è un codice a barre e il campo è vuoto, lo legge e cerca il prodotto.
      if(!codeInput.value.trim()){ try{ const code=await decodeBarcodeFromFile(file); if(code){ codeInput.value=cleanCode(code); node.querySelector("#itemLookupBtn").click(); } }catch(e){} }
    };
    photoInput.addEventListener("change",()=>takePhoto(photoInput));
    galleryInput.addEventListener("change",()=>takePhoto(galleryInput));
    removeBtn.addEventListener("click",()=>{ draft.photo=""; paint(); });
    node.querySelector("#deleteItemBtn").addEventListener("click",()=>{
      const cur=state.lists.find(x=>x.id===listId); if(!cur) return close();
      // v1.32.0 — Va nel cestino della lista, come con lo scorrimento, e si può annullare.
      markDeleted(it.id); cur.items=cur.items.filter(x=>x.id!==it.id);
      const entry=trashListItem(cur,it);
      persist(); renderCoupleLists(); if(listDetailRefresh) listDetailRefresh(); close();
      showActionToast(`🗑 “${it.text}” nel cestino`,"Annulla",()=>{ const l2=state.lists.find(x=>x.id===listId); if(!l2) return;
        if(entry) restoreTrashEntry(l2,entry.id); else l2.items.push(it);
        persist(); renderCoupleLists(); if(listDetailRefresh) listDetailRefresh(); });
    });
    node.querySelector("#saveItemBtn").addEventListener("click",()=>{
      const text=nameInput.value.trim();
      if(!text){ showToast("Scrivi il nome"); nameInput.focus(); return; }
      if(TD){ Object.assign(it,{text:text.slice(0,120),forWhom:draft.forWhom,due:/^\d{4}-\d{2}-\d{2}$/.test(dueInput.value)?dueInput.value:(repSel?todayISO():""),repeat:repSel||""}); persist(); renderCoupleLists(); if(listDetailRefresh) listDetailRefresh(); close(); return; }
      const price=parseAmount(priceInput.value);
      Object.assign(it,{text:text.slice(0,120),price:price>0?Math.round(price*100)/100:null,code:cleanCode(codeInput.value),photo:draft.photo,image:draft.image,links:draft.links,url:draft.links[0]?.url||draft.url||"",qty:draft.qty,aisle:draft.aisle,forWhom:draft.forWhom,prio:draft.prio?"high":""});
      if(draft.fav!==isFavorite(it.text)) setFavorite(it.text,draft.fav,draft.aisle);
      if(sizeInput) it.size=normSize(sizeInput.value);
      if(listKind(l)==="shopping"&&draft.place&&draft.place!==itemPlace(it)) setItemPlace(l,it,draft.place);
      if(!persist()){ showToast("Spazio pieno: togli qualche foto dalle liste"); return; }
      renderCoupleLists(); if(listDetailRefresh) listDetailRefresh(); close();
    });
    paint();
  });
}

/* ---------------- Add Transaction sheet ---------------- */
function openAddTransaction(txId,prefill=null){
  const editing=!!txId;
  const existing=editing ? state.transactions.find(t=>t.id===txId) : null;
  if(editing && !existing) return;
  // Trasferimenti e prelievi hanno il proprio pannello, anche in modifica.
  if(existing?.type==="transfer") return openTransferForm(txId);
  txType = existing?.type || "expense";
  selectedCategoryId = existing?.categoryId || prefill?.categoryId || null;
  selectedAccountId = existing?.accountId || defaultPayerId();
  let destinationAccountId = existing?.toAccountId || null;

  openSheet("tpl-add-transaction", (node, close)=>{
    // v1.21.0 — spesa registrata da una lista: si vede da quale lista e cosa c'era, con il link alla lista.
    if(existing?.listId){
      const ll=state.lists.find(x=>x.id===existing.listId);
      const box=document.createElement("div"); box.className="tx-list-link";
      box.innerHTML=`<span class="tx-list-ic" aria-hidden="true">🛒</span><span class="tx-list-tx"><b>Dalla lista ${escapeHtml(ll?`${ll.emoji} ${ll.name}`:"(lista eliminata)")}</b>${existing.note?`<small>${escapeHtml(existing.note)}</small>`:""}</span>${ll?`<button type="button" class="pill-btn mini-btn">Apri ›</button>`:""}`;
      box.querySelector("button")?.addEventListener("click",()=>{ close(); setTimeout(()=>openListDetail(ll.id),250); });
      const head=node.querySelector(".sheet-head"); (head||node.firstElementChild).after(box);
    }
    const amountInput = node.querySelector("#amountInput");
    const nameInput=node.querySelector("#txNameInput");
    if(!existing&&navigator.clipboard&&navigator.clipboard.readText){ const ar=node.querySelector(".add-amount-row")||amountInput.closest(".field-row")||amountInput.parentElement; /* 1.54.0 — da Bilancio (💑 Copia per Noi Due) */
      const pb=document.createElement("button"); pb.type="button"; pb.className="tx-paste"; pb.textContent="📋 Incolla da Bilancio"; ar.after(pb);
      pb.addEventListener("click",async()=>{ let s=""; try{ s=await navigator.clipboard.readText(); }catch(e){ showToast("Non riesco a leggere gli appunti: consenti \"Incolla\""); return; }
        const P=parsePastedTx(s); if(!P){ showToast("Negli appunti non c'è una spesa: in Bilancio tocca il movimento › 💑 Copia per Noi Due"); return; }
        amountInput.value=String(P.amount.toFixed(2)).replace(".",","); amountInput.dispatchEvent(new Event("input"));
        if(P.name) nameInput.value=P.name;
        const di=node.querySelector("#dateInput"); if(di&&P.date&&P.date<=todayISO()) { di.value=P.date; di.dispatchEvent(new Event("change")); }
        if(P.cat){ const c=state.categories.find(x=>normName(x.name)===normName(P.cat)); if(c){ selectedCategoryId=c.id; try{ node.querySelector(`[data-cat-id="${c.id}"]`)?.click(); }catch(e){} } }
        showToast(`Incollato: ${fmt(P.amount)}${P.name?" · "+P.name:""}: scegli chi ha pagato e salva`); }); }
    amountInput.value = existing ? String(existing.amount).replace(".",",") : (prefill?.amount>0 ? String(Math.round(prefill.amount*100)/100).replace(".",",") : "");
    nameInput.value=existing?.name || prefill?.name || "";
    autoGrowAmountInput(amountInput);
    const dateInput = node.querySelector("#dateInput");
    const noteInput = node.querySelector("#noteInput");
    const catChipsGrouped = node.querySelector("#categoryChipsGrouped");
    const accChips = node.querySelector("#accountChips");
    const destinationChips = node.querySelector("#destinationAccountChips");
    const typeToggle = node.querySelector("#typeToggle");
    const categoryRow=node.querySelector("#txCategoryRow"), destinationRow=node.querySelector("#destinationAccountRow");

    const today = new Date();
    const inViewedMonth = today.getFullYear()===viewYear && today.getMonth()===viewMonth;
    dateInput.value = existing?.date || (periodModes.home==="day" ? selectedDate() : inViewedMonth ? todayISO() : `${viewYear}-${pad2(viewMonth+1)}-01`);
    // I movimenti reali non possono avere una data futura: per quelli si usa Pianificato.
    dateInput.max = todayISO();
    noteInput.value = existing?.note || prefill?.note || "";
    const receiptField=mountReceiptField(node.querySelector(".note-field"), existing?.receipt||""); // v1.51.0 — F8

    let catTouched=!!(existing?.categoryId||prefill?.categoryId);
    function renderCatChips(){
      renderCategoryPicker(catChipsGrouped, txType, ()=>selectedCategoryId, (id,o)=>{ selectedCategoryId=id; if(o&&o.user) catTouched=true; });
    }
    nameInput.addEventListener("input",()=>{
      if(catTouched||txType==="transfer") return;
      const g=guessCategoryFor(nameInput.value,txType);
      if(g&&g!==selectedCategoryId){ selectedCategoryId=g; catChipsGrouped._activeMacro=null; renderCatChips(); }
    });
    function renderAccChips(){
      accChips.innerHTML = "";
      state.accounts.forEach(a=>{
        const chip = document.createElement("button");
        chip.className = "chip" + (selectedAccountId===a.id ? " active":"");
        chip.innerHTML = `<span class="em">●</span>${escapeHtml(a.name)}`;
        chip.querySelector(".em").style.color = safeColor(a.color);
        chip.addEventListener("click", ()=>{ selectedAccountId=a.id; renderAccChips(); if(txType==="transfer") renderDestinationChips(); });
        accChips.appendChild(chip);
      });
      if(!selectedAccountId) selectedAccountId = state.accounts[0]?.id || null;
    }
    function renderDestinationChips(){
      destinationChips.innerHTML="";
      state.accounts.filter(a=>a.id!==selectedAccountId).forEach(a=>{
        const chip=document.createElement("button");chip.className="chip"+(destinationAccountId===a.id?" active":"");
        chip.innerHTML=`<span class="em">●</span>${escapeHtml(a.name)}`;chip.querySelector(".em").style.color=safeColor(a.color);
        chip.addEventListener("click",()=>{destinationAccountId=a.id;renderDestinationChips();});destinationChips.appendChild(chip);
      });
      if(destinationAccountId===selectedAccountId) destinationAccountId=null;
    }
    function renderTypeFields(){
      const transfer=txType==="transfer";
      categoryRow.hidden=transfer; destinationRow.hidden=!transfer;
      // v1.10.5: un trasferimento non ha un nome: si chiama con i due conti coinvolti.
      const nameRow=nameInput.closest(".field-row"); if(nameRow) nameRow.hidden=transfer;
      if(!transfer) renderCatChips(); else {selectedCategoryId=null;renderDestinationChips();}
    }

    typeToggle.querySelectorAll(".type-opt").forEach(opt=>{
      opt.classList.toggle("active",opt.dataset.type===txType);
      opt.addEventListener("click", ()=>{
        typeToggle.querySelectorAll(".type-opt").forEach(o=>o.classList.remove("active"));
        opt.classList.add("active");
        txType = opt.dataset.type;
        selectedCategoryId = null;
        catChipsGrouped._activeMacro = null;
        renderTypeFields();
      });
    });

    renderAccChips();
    renderTypeFields();
    { const tt=node.querySelector("#typeToggle"); if(tt) tt.hidden=txType!=="income"; }
    { const h=node.querySelector("#txFormTitle"); if(h) h.textContent=existing?(txType==="income"?"Modifica entrata":"Modifica spesa"):(txType==="income"?"Nuova entrata":"Nuova spesa"); }
    const split=mountSplitPicker(node, destinationRow, {account:()=>selectedAccountId, toAccount:()=>destinationAccountId, type:()=>txType, amount:()=>parseAmount(amountInput.value), initial:existing?.split || prefill?.split, initialGroup:existing?.groupId || prefill?.groupId,
      setAccount:id=>{ selectedAccountId=id; }, accRow:accChips.closest(".field-row"), onAccount:()=>renderAccChips()});

    node.querySelector("#saveTxBtn").addEventListener("click", ()=>{
      const amount = parseAmount(amountInput.value);
      const transfer=txType==="transfer";
      const missing=[]; if(!transfer&&!nameInput.value.trim()) missing.push("nome"); if(amount<=0) missing.push("importo"); if(!transfer&&!selectedCategoryId) missing.push("categoria"); if(!selectedAccountId) missing.push("conto"); if(transfer&&!destinationAccountId) missing.push("conto destinazione"); if(!dateInput.value) missing.push("data");
      if(missing.length){showToast("Inserisci: "+missing.join(", "));if(amount<=0) amountInput.focus();return;}
      if(dateInput.value > todayISO()){
        showToast("Per una data futura usa un movimento Pianificato");
        dateInput.focus();
        return;
      }

      const t = existing || {id:uid()};
      { const rc=receiptField&&receiptField.get(); if(rc) t.receipt=rc; else delete t.receipt; } // v1.51.0 — F8
      const beforeEdit=existing?JSON.parse(JSON.stringify(existing)):null; // v1.50.0 — per "Modificato · Annulla"
      const budgetBefore=budgetCheckBefore(existing?existing.categoryId:selectedCategoryId,dateInput.value);
      t.date=dateInput.value; t.amount=amount; t.type=txType;
      t.name=transfer?transferName(selectedAccountId,destinationAccountId):nameInput.value.trim(); t.categoryId=transfer?null:selectedCategoryId; t.accountId=selectedAccountId; t.toAccountId=transfer?destinationAccountId:null; t.note=noteInput.value.trim();
      t.split=transfer?null:split.get();
      t.groupId=transfer?null:split.getGroup();
      if(!editing) state.transactions.push(t);
      if(!editing && typeof prefill?.onSaved==="function") prefill.onSaved(t);
      state.couple.lastPayer=accOwner(t.accountId);
      persist();
      const d = new Date(t.date+"T00:00:00");
      viewYear = d.getFullYear(); viewMonth = d.getMonth();
      renderAll();
      close();
      /* v1.50.0 — F6: avviso quando questa spesa fa passare l'85% o il 100% del budget di coppia della categoria.
                   F12: dopo una modifica, "Modificato · Annulla" per 5 secondi. */
      const budgetMsg=t.type==="expense"?budgetCrossMessage(t.categoryId,t.date,budgetBefore):"";
      if(beforeEdit && stableStr(beforeEdit)!==stableStr(t)){
        showActionToast(budgetMsg?`Modificato · ${budgetMsg}`:`✏️ Modificato · ${balanceLine()}`,"Annulla",()=>{
          const cur=state.transactions.find(x=>x.id===beforeEdit.id); if(!cur) return;
          Object.keys(cur).forEach(k=>delete cur[k]); Object.assign(cur,beforeEdit);
          balanceCache.clear(); persist(); renderAll(); showToast("Modifica annullata");
        });
      } else showToast(budgetMsg?`${budgetMsg} · ${balanceLine()}`:`✓ Salvato · ${balanceLine()}`); // 1.56.0 — con quanto si deve aggiornato
    });

  });
}
/* v1.10.7 — Il "+" apre sempre la stessa scelta, in tutte le sezioni tranne Altro. */
function openAddChoice(){
  document.getElementById("movementActionOverlay")?.remove();
  const overlay=document.createElement("div");
  overlay.id="movementActionOverlay";
  overlay.className="movement-action-overlay";
  overlay.innerHTML=`
    <div class="movement-action-menu" role="dialog" aria-modal="true" aria-label="Scegli cosa aggiungere">
      <div class="movement-action-handle" aria-hidden="true"></div>
      <p class="movement-action-title">Cosa vuoi aggiungere?</p>
      <div class="movement-action-buttons add-choice-grid">
        <button type="button" class="movement-action-btn add-recent add-main" data-add-kind="tx"><span class="movement-action-icon" aria-hidden="true">＋</span><span>Spesa</span></button>
        <button type="button" class="movement-action-btn add-settle-small" data-add-kind="settle"><span class="movement-action-icon" aria-hidden="true">🤝</span><span>Rimborso</span></button>
        <button type="button" class="movement-action-btn add-fixed" data-add-kind="fixed"><span class="movement-action-icon" aria-hidden="true">🔁</span><span>Spesa fissa</span></button>
        <button type="button" class="movement-action-btn add-list" data-add-kind="list"><span class="movement-action-icon" aria-hidden="true">🛒</span><span>Da comprare</span></button>
        <button type="button" class="movement-action-btn add-todo" data-add-kind="todo"><span class="movement-action-icon" aria-hidden="true">✅</span><span>Da fare</span></button>
      </div>
      <button type="button" class="movement-action-cancel">Annulla</button>
    </div>`;
  const go=fn=>()=>{overlay.remove();fn();};
  overlay.querySelector('[data-add-kind="tx"]').addEventListener("click",go(()=>openAddTransaction()));
  overlay.querySelector('[data-add-kind="settle"]').addEventListener("click",go(()=>openSettleForm("all")));
  overlay.querySelector('[data-add-kind="fixed"]').addEventListener("click",go(()=>openRecurringForm()));
  overlay.querySelector('[data-add-kind="list"]').addEventListener("click",go(()=>{ if(state.lists.length===1) openListDetail(state.lists[0].id); else switchView("liste"); }));
  // v1.50.0 — "Da fare" dal +: apre la lista To-do (o la fa scegliere se ce n'è più di una)
  overlay.querySelector('[data-add-kind="todo"]').addEventListener("click",go(()=>openTodoFromPlus()));

  overlay.querySelector(".movement-action-cancel").addEventListener("click",()=>overlay.remove());
  overlay.addEventListener("click",e=>{if(e.target===overlay) overlay.remove();});
  document.body.appendChild(overlay);
  bindOverlaySwipeDismiss(overlay);
  requestAnimationFrame(()=>overlay.classList.add("show"));
}
function openTodoFromPlus(){
  const todos=state.lists.filter(isTodoList);
  if(todos.length===1){ openListDetail(todos[0].id); return; }
  if(!todos.length){ switchView("liste"); showToast("Crea una lista ✅ To-do con “Nuova lista”"); return; }
  if(!window.SuiteSync){ switchView("liste"); return; }
  SuiteSync.modal(`<h3>In quale lista?</h3><div class="todo-pick">${todos.map(l=>`<button type="button" class="todo-pick-btn" data-todo-pick="${escapeHtml(l.id)}"><span aria-hidden="true">${escapeHtml(l.emoji)}</span><b>${escapeHtml(l.name)}</b><small>${(l.items||[]).filter(i=>!i.done).length} da fare</small></button>`).join("")}</div><div class="app-update-actions one"><button type="button" data-suite-close>Annulla</button></div>`,(wrap,close)=>{
    wrap.querySelectorAll("[data-todo-pick]").forEach(b=>b.addEventListener("click",()=>{ close(); openListDetail(b.dataset.todoPick); }));
  });
}
/* v1.10.8 — Trasferimento come sezione a sé dal "+": stesso stile del Prelievo ATM.

   Resta un movimento reale di tipo "transfer" (compare nei Movimenti recenti). */
function openTransferForm(txId=null){
  const existing=txId?state.transactions.find(t=>t.id===txId&&t.type==="transfer"):null;
  let fromId=existing?.accountId||state.accounts.find(a=>a.id===state.mainAccountId)?.id||state.accounts[0]?.id||null;
  let toId=existing?.toAccountId||null;
  openSheet("tpl-transfer",(node,close)=>{
    const amountInput=node.querySelector("#transferAmountInput"), dateInput=node.querySelector("#transferDateInput"), noteInput=node.querySelector("#transferNoteInput");
    const fromChips=node.querySelector("#transferFromChips"), toChips=node.querySelector("#transferToChips"), summary=node.querySelector("#transferSummary");
    const today=new Date(), inViewedMonth=today.getFullYear()===viewYear&&today.getMonth()===viewMonth;
    dateInput.value=existing?.date||(periodModes.home==="day"?selectedDate():inViewedMonth?todayISO():`${viewYear}-${pad2(viewMonth+1)}-01`);
    dateInput.max=todayISO();
    if(existing){
      
      amountInput.value=String(existing.amount).replace(".",",");
      noteInput.value=existing.note||"";
    }
    autoGrowAmountInput(amountInput);
    const chips=(wrap,getSel,setSel,exclude)=>{
      wrap.innerHTML="";
      state.accounts.filter(a=>a.id!==exclude).forEach(a=>{
        const b=document.createElement("button");b.type="button";b.className="chip"+(getSel()===a.id?" active":"");
        b.innerHTML=`<span class="em">●</span>${escapeHtml(a.name)}`;b.querySelector(".em").style.color=safeColor(a.color);
        b.addEventListener("click",()=>{setSel(a.id);paint();});wrap.appendChild(b);
      });
    };
    const paint=()=>{
      if(toId===fromId) toId=null;
      chips(fromChips,()=>fromId,v=>{fromId=v;},null);
      chips(toChips,()=>toId,v=>{toId=v;},fromId);
      const amt=parseAmount(amountInput.value);
      summary.textContent=amt>0&&fromId&&toId?`${transferName(fromId,toId)} · ${fmt(amt)}`:"";
    };
    amountInput.addEventListener("input",paint);
    const split=mountSplitPicker(node, toChips.closest(".field-row"), {account:()=>fromId, toAccount:()=>toId, type:()=>"transfer", amount:()=>parseAmount(amountInput.value), initialGroup:existing?.groupId});
    const del=node.querySelector("#deleteTransferBtn");
    if(existing){
      del.hidden=false;
      del.addEventListener("click",async()=>{
        if(!await askConfirm("Eliminare questo trasferimento?",{ok:"Elimina",danger:true})) return;
        moveToTrash("transaction",existing); const deleted=state.trash[0]?.id;
        state.transactions=state.transactions.filter(x=>x.id!==existing.id);
        persist();renderAll();close();if(deleted) showUndo("Trasferimento eliminato",deleted);
      });
    }
    node.querySelector("#saveTransferBtn").addEventListener("click",()=>{
      const amount=parseAmount(amountInput.value);
      const missing=[]; if(amount<=0) missing.push("importo"); if(!fromId) missing.push("conto di partenza"); if(!toId) missing.push("conto destinazione"); if(!dateInput.value) missing.push("data");
      if(missing.length){showToast("Inserisci: "+missing.join(", "));if(amount<=0) amountInput.focus();return;}
      if(dateInput.value>todayISO()){showToast("Un trasferimento non può avere una data futura");dateInput.focus();return;}
      const t=existing||{id:uid()};
      Object.assign(t,{date:dateInput.value,amount,type:"transfer",name:transferName(fromId,toId),categoryId:null,accountId:fromId,toAccountId:toId,note:noteInput.value.trim()});
      const settle=Math.abs(txDebt(t))>0;
      t.groupId=settle?split.getGroup():null;
      if(!settle) delete t.settleAlloc;
      else if(t.settleAlloc) rescaleAlloc(t);
      if(!existing) state.transactions.push(t);
      persist();
      const d=new Date(t.date+"T00:00:00"); viewYear=d.getFullYear(); viewMonth=d.getMonth();
      renderAll();close();
      showToast(existing?"Trasferimento aggiornato":"Trasferimento registrato");
    });
    paint();
  });
}
/* v1.42.0 — il "+" si nasconde mentre scorri verso il basso e torna quando risali. */
(function(){
  const fab=document.getElementById("fabAdd"); if(!fab) return;
  let last=window.scrollY||0, busy=false;
  window.addEventListener("scroll",()=>{
    if(busy) return; busy=true;
    requestAnimationFrame(()=>{
      const y=window.scrollY||0, d=y-last;
      if(Math.abs(d)>6){ fab.classList.toggle("is-tucked", d>0 && y>120); last=y; }
      busy=false;
    });
  },{passive:true});
})();
document.getElementById("fabAdd").addEventListener("click", e=>{
  e.preventDefault();e.stopPropagation();
  openAddChoice();
});
/* v1.24.0 — Un solo occhio, fermo in alto a destra in tutte le schede. */
document.getElementById("toggleBalanceFixed")?.addEventListener("click",toggleBalances);

function openTrash(){
  openSheet("tpl-trash", (node)=>{
    const list=node.querySelector("#trashList"), empty=node.querySelector("#trashEmptyHint");
    const labels={transaction:"Movimento",recurring:"Ricorrente",planned:"Pianificata"};
    (state.trash||[]).forEach(entry=>{
      const d=entry.data, row=document.createElement("div"); row.className="template-manage-row";
      row.innerHTML=`<span class="ic">🗑️</span><span class="info"><p class="nm">${labels[entry.kind]}</p><p class="sub">${escapeHtml(d.name || categoriesById()[d.categoryId]?.name || "Elemento eliminato")}</p></span><button class="pill-btn trash-restore">Ripristina</button>`;
      // v1.50.0 — dopo il ripristino la riga sparisce e compare "Ripristinato" (prima restava lì e un secondo tocco non faceva nulla)
      row.querySelector(".trash-restore").addEventListener("click",()=>{
        if(restoreTrashItem(entry.id)===false) return;
        row.remove(); empty.hidden=list.children.length>0;
        showToast(`Ripristinato: ${d.name || labels[entry.kind] || "elemento"}`);
      });
      list.appendChild(row);
    });
    empty.hidden=list.children.length>0;
  });
}

document.getElementById("openTrashBtn").addEventListener("click",openTrash);

/* ---------------- Transaction detail sheet ---------------- */
/* v1.51.0 — F8: campo "Scontrino" nel pannello della spesa e foto a tutto schermo.
   Solo se il telefono ha IndexedDB (altrimenti la foto finirebbe nei dati sincronizzati e li appesantirebbe). */
function bindReceiptThumb(btn,getRef){
  if(!btn) return;
  const img=btn.querySelector("img");
  const paint=()=>{ const ref=getRef(), src=ref?photoSrc(ref):""; img.src=src||""; img.hidden=!src; btn.classList.toggle("missing",!!ref&&!src); btn.title=ref&&!src?"Scontrino non ancora arrivato su questo telefono":""; };
  const onPhoto=()=>{ if(!btn.isConnected){ document.removeEventListener("nd-photo",onPhoto); return; } paint(); };
  document.addEventListener("nd-photo",onPhoto);
  btn.addEventListener("click",()=>{ const src=photoSrc(getRef()); if(src) openReceiptView(src); else showToast("Lo scontrino non è ancora arrivato su questo telefono"); });
  paint(); return paint;
}
function openReceiptView(src){
  document.getElementById("ndReceiptView")?.remove();
  const ov=document.createElement("div"); ov.id="ndReceiptView"; ov.className="nd-receipt-view"; ov.setAttribute("role","dialog"); ov.setAttribute("aria-modal","true"); ov.setAttribute("aria-label","Scontrino");
  ov.innerHTML=`<img alt="Scontrino"><button type="button" class="sheet-close" aria-label="Chiudi">✕</button>`;
  ov.querySelector("img").src=src;
  ov.addEventListener("click",()=>ov.remove());
  document.body.appendChild(ov); ov.querySelector("button").focus?.();
}
function mountReceiptField(after,initial){
  if(!after||!PhotoStore.available) return null;
  const row=document.createElement("div"); row.className="field-row receipt-field";
  row.innerHTML=`<label>Scontrino (facoltativo)</label><div class="receipt-row"><button type="button" class="receipt-thumb" data-rc="view" aria-label="Vedi lo scontrino" hidden><img alt=""></button><button type="button" class="pill-btn" data-rc="cam">📷 Foto</button><button type="button" class="pill-btn" data-rc="gal">🖼️ Galleria</button><button type="button" class="pill-btn" data-rc="del" hidden>Togli</button></div>`
    +`<input type="file" accept="image/*" capture="environment" data-rc="incam" hidden><input type="file" accept="image/*" data-rc="ingal" hidden>`;
  after.after(row);
  let value=initial||"";
  const q=k=>row.querySelector(`[data-rc="${k}"]`);
  const thumb=bindReceiptThumb(q("view"),()=>value);
  const paint=()=>{ q("view").hidden=!value; q("del").hidden=!value; q("cam").textContent=value?"📷 Cambia":"📷 Foto"; thumb&&thumb(); };
  const take=async input=>{ const file=input.files&&input.files[0]; input.value=""; if(!file) return;
    try{ value=await compressPhoto(file,1100,0.7); paint(); }catch(e){ showToast("Foto non leggibile"); } };
  q("cam").addEventListener("click",()=>q("incam").click());
  q("gal").addEventListener("click",()=>q("ingal").click());
  q("incam").addEventListener("change",()=>take(q("incam")));
  q("ingal").addEventListener("change",()=>take(q("ingal")));
  q("del").addEventListener("click",()=>{ value=""; paint(); });
  paint();
  return {get:()=>value};
}
function openTxDetail(txId){
  const t = state.transactions.find(x=>x.id===txId);
  if(!t) return;
  openSheet("tpl-tx-detail", (node, close)=>{
    const transfer=t.type==="transfer";
    const cat = transfer ? {name:"Trasferimento",emoji:"↔"} : (t.isBalanceAdjustment ? {name:"Rettifica saldo",emoji:"⚖️"} : (categoriesById()[t.categoryId] || { name:"Categoria eliminata", emoji:"❔" }));
    const acc = accountsById()[t.accountId] || { name:"Conto eliminato" };
    const destination=accountsById()[t.toAccountId] || {name:"Conto eliminato"};
    node.querySelector("#txDetailBody").innerHTML = `
      <div class="tx-detail-row"><span class="k">Importo</span><span class="v ${t.type}">${transfer?"↔":t.type==="income"?"+":""}${fmt(t.amount)}</span></div>
      ${transfer?`<div class="tx-detail-row"><span class="k">Da conto</span><span class="v">${escapeHtml(accLabel(acc))}</span></div><div class="tx-detail-row"><span class="k">A conto</span><span class="v">${escapeHtml(accLabel(destination))}</span></div>`:`<div class="tx-detail-row"><span class="k">Categoria</span><span class="v">${escapeHtml(cat.emoji)} ${escapeHtml(cat.name)}</span></div>`}
      ${coupleDetailRows(t)}
      <div class="tx-detail-row"><span class="k">Data</span><span class="v">${t.date.split("-").reverse().join("/")}</span></div>
      ${t.recurringId?`<div class="tx-detail-row"><span class="k">Origine</span><span class="v">Movimento ricorrente</span></div>`:t.plannedId?`<div class="tx-detail-row"><span class="k">Origine</span><span class="v">Movimento pianificato</span></div>`:""}
      ${t.note?`<div class="tx-detail-row"><span class="k">Nota</span><span class="v">${escapeHtml(t.note)}</span></div>`:""}
      ${t.receipt?`<div class="tx-detail-row"><span class="k">Scontrino</span><span class="v"><button type="button" class="receipt-thumb" id="txReceiptView" aria-label="Vedi lo scontrino"><img alt=""></button></span></div>`:""}
    `;
    if(t.receipt) bindReceiptThumb(node.querySelector("#txReceiptView"),()=>t.receipt); // v1.51.0 — F8
    // Il tap singolo mostra solo il riepilogo. Modifica/Duplica/Elimina restano nel menu da pressione prolungata.
    node.querySelector(".detail-actions")?.remove();
    node.querySelector("#deleteTxBtn")?.remove();
  });
}

function openScheduledDetail(kind, id, occurrenceDate){
  const item = kind==="recurring" ? state.recurring.find(x=>x.id===id) : state.planned.find(x=>x.id===id);
  if(!item) return;
  openSheet("tpl-scheduled-detail", (node, close)=>{
    const cat = categoriesById()[item.categoryId] || { name:"Categoria eliminata", emoji:"❔" };
    const acc = accountsById()[item.accountId] || { name:"Conto eliminato" };
    const date = occurrenceDate || item.nextDate || item.date;
    node.querySelector("#scheduledDetailTitle").textContent = kind==="recurring" ? "Dettaglio ricorrente" : "Dettaglio pianificata";
    node.querySelector("#scheduledDetailBody").innerHTML = `
      <div class="tx-detail-row"><span class="k">Stato</span><span class="v"><span class="status-badge ${kind}">${kind==="recurring"?(item.active===false?"Sospesa":"Ricorrente attiva"):"Pianificata"}</span></span></div>
      <div class="tx-detail-row"><span class="k">Importo</span><span class="v ${item.type}">${item.type==="income"?"+":"−"}${fmt(item.amount)}</span></div>
      <div class="tx-detail-row"><span class="k">Categoria</span><span class="v">${escapeHtml(cat.emoji)} ${escapeHtml(cat.name)}</span></div>
      <div class="tx-detail-row"><span class="k">Carta destinataria</span><span class="v">${escapeHtml(accLabel(acc))}</span></div>
      <div class="tx-detail-row"><span class="k">${kind==="recurring"?"Prossima data":"Data"}</span><span class="v">${date ? date.split("-").reverse().join("/") : "—"}</span></div>
      ${kind==="recurring"?`<div class="tx-detail-row"><span class="k">Frequenza</span><span class="v">${FREQ_LABEL[item.freq]||"—"}</span></div><div class="tx-detail-row"><span class="k">Durata</span><span class="v">${recurringDurationLabel(item)}</span></div>`:""}
      ${item.note?`<div class="tx-detail-row"><span class="k">Nota</span><span class="v">${escapeHtml(item.note)}</span></div>`:""}
    `;
    // Il tap singolo mostra solo il riepilogo. Le azioni sono disponibili con pressione prolungata.
    node.querySelector(".detail-actions")?.remove();
    node.querySelector("#deleteScheduledBtn")?.remove();
  });
}

function buildLineSVG(data, color){
  const w=320, h=150, padL=6, padB=22, padT=14;
  const vals = data.map(d=>d.balance);
  const min = Math.min(0, ...vals);
  const max = Math.max(1, ...vals);
  const range = (max-min) || 1;
  const stepX = data.length>1 ? (w-padL*2)/(data.length-1) : 0;
  const points = data.map((d,i)=>{
    const x = padL + i*stepX;
    const y = padT + (h-padT-padB) - ((d.balance-min)/range)*(h-padT-padB);
    return {x,y};
  });
  const path = points.map(p=>`${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const step = Math.max(1, Math.ceil(data.length/6));
  let labels = "";
  data.forEach((d,i)=>{
    if(i%step===0 || i===data.length-1){
      labels += `<text x="${points[i].x.toFixed(1)}" y="${h-6}" text-anchor="middle" font-size="9" fill="var(--ink-soft)" font-family="system-ui">${d.label}</text>`;
    }
  });
  const dots = points.map((p,i)=>`<circle class="chart-point" data-point-index="${i}" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.2" fill="#E8A33D" stroke="var(--paper)" stroke-width="1.5"><title>${data[i].label}: ${maskAmt(fmt(data[i].balance))}</title></circle>`).join("");
  const zeroY = (padT + (h-padT-padB) - ((0-min)/range)*(h-padT-padB)).toFixed(1);
  return `<svg class="chart money-line" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <line x1="${padL}" y1="${zeroY}" x2="${w-padL}" y2="${zeroY}" stroke="var(--line)" stroke-width="1" stroke-dasharray="3 5"/>
    <polyline points="${path}" fill="none" stroke="${color || "var(--ink)"}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
    ${dots}${labels}
  </svg>`;
}

function pointDetail(d){
  const day=d.date?d.date.split("-").reverse().join("/"):d.label;
  const delta=(d.income||0)-(d.expense||0);
  if(balancesHidden) return `<strong>${day}</strong><span>Saldo: ••••</span><span>Variazione: ••••</span>`;
  return `<strong>${day}</strong><span>Saldo: ${fmt(d.balance)}</span><span class="${delta<0?"neg":"pos"}">${delta===0?"Nessuna variazione":`${delta>0?"+":"−"}${fmt(Math.abs(delta))} nel giorno`}</span>`;
}
function setupLineChart(wrap,data){
  if(!wrap) return;
  wrap._chartData=data;
  let tip=wrap.querySelector(".chart-tooltip");
  if(!tip){tip=document.createElement("div");tip.className="chart-tooltip";wrap.appendChild(tip);}
  const show=i=>{const d=data[i];if(!d)return;tip.innerHTML=pointDetail(d);tip.classList.add("show");};
  wrap.querySelectorAll(".chart-point").forEach(p=>{
    const i=Number(p.dataset.pointIndex);
    p.addEventListener("pointerdown",e=>{e.stopPropagation();show(i);p.setPointerCapture?.(e.pointerId);});
    p.addEventListener("pointerenter",()=>show(i));
  });
  wrap.onpointermove=e=>{if(!e.buttons)return;const points=[...wrap.querySelectorAll(".chart-point")];if(!points.length)return;let best=0,bestDist=Infinity;points.forEach((p,i)=>{const r=p.getBoundingClientRect(),d=Math.abs(e.clientX-(r.left+r.width/2));if(d<bestDist){best=i;bestDist=d;}});show(best);};
  wrap._chartHelp="Tieni premuto un punto: vedi saldo e variazione della giornata.";
  makeChartExpandable(wrap,"Saldo cumulato",wrap._chartHelp,data);
}
function makeChartExpandable(wrap,title,help,data){
  if(!wrap)return;
  wrap.tabIndex=0;wrap.setAttribute("role","button");wrap.setAttribute("aria-label",`Ingrandisci ${title}`);
  wrap.onclick=e=>{if(e.target.closest(".chart-point"))return;openChartFullscreen(title,help,wrap.querySelector("svg"),data);};
  wrap.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();openChartFullscreen(title,help,wrap.querySelector("svg"),data);}};
}
function openChartFullscreen(title,help,svg,data){
  if(!svg)return;
  openSheet("tpl-chart-fullscreen",node=>{
    node.querySelector("#chartFullscreenTitle").textContent=title;
    node.querySelector("#chartFullscreenHelp").textContent=help||"Tocca il grafico per il dettaglio.";
    const body=node.querySelector("#chartFullscreenBody"), clone=svg.cloneNode(true);body.appendChild(clone);
    if(data) setupLineChart(body,data);
  });
}
function openChartInfo(kind){
  const ndTitle={fisse:"Spese fisse",categoria:"Categoria",gruppo:"Gruppo",dividi:"Chi ha pagato e per chi",gruppi:"Gruppi",liste:"Liste"}[kind];
  const text={
    categoria:"Dice cosa avete comprato (Spesa, Ristoranti, Bollette…). Serve per i grafici e per cercare i movimenti; non cambia chi deve soldi a chi.",
    gruppo:"Dice in quale conto tra voi finisce la spesa (es. Casa, Spese di coppia, Viaggi). Ogni gruppo ha il suo saldo; in Saldi vedi il totale e il saldo di ciascun gruppo.",
    dividi:"Scegli chi ha tirato fuori i soldi e di chi è la spesa. A metà: l'altro deve metà. Tutta dell'altro: l'altro deve tutto. Solo mia/sua: non si divide e il saldo non cambia. Cassa comune: pagata con i soldi di tutti e due, nessuno deve niente. Sotto vedi subito chi dovrà cosa.",
    fisse:"Spese che si ripetono, come affitto, bollette o abbonamenti. Scegli quanto, ogni quanto, chi paga, il gruppo e come dividere: alla data giusta la spesa viene registrata da sola nei movimenti e aggiorna il saldo tra voi. Tocca una spesa fissa per modificarla, metterla in pausa o eliminarla.",
    gruppi:"Ogni gruppo è un conto separato tra voi, con il suo saldo (es. Casa, Viaggio a Lisbona). Il numero grande in alto è la somma di tutti i gruppi. Tocca un gruppo per vederne i movimenti o saldarlo.",
    liste:"Ci sono tre tipi di lista, che scegli quando la crei (e cambi da Modifica): 🛒 Spesa — i prodotti spuntati tornano da comprare quando esci; 🛍️ Classica — cose da comprare una volta; ✅ To-do — cose da fare, con chi lo fa, la scadenza e la ripetizione (es. ogni settimana). Tieni premuta una lista per modificarla o eliminarla. Tocca una lista per aggiungere articoli: scrivendoli, incollando una lista (ogni riga diventa un articolo) o con una foto. Tocca un prodotto quando lo prendi: finisce in “Acquistato” con data e ora e nella cronologia 🕘 (linguetta a destra). Scorrendo puoi metterlo nei ★ preferiti o eliminarlo: va nel cestino della lista (🗑 in fondo); dalla pagina Liste trovi il cestino di tutte le liste. Gli acquistati si possono registrare come spesa.",
    ripartizione:"Mostra come entrate o uscite del periodo selezionato sono distribuite fra categorie o macrocategorie. Non considera i trasferimenti fra conti.",
    andamento:"Entrate/Uscite mostra i flussi del periodo. Saldo cumulato mostra il saldo reale, partendo dal saldo presente prima dell’inizio del periodo. Tieni premuto un punto per leggere il giorno.",
    conti:"Mostra la variazione netta di ciascun conto nel periodo scelto. I trasferimenti compaiono come uscita nel conto di origine e entrata in quello di destinazione."
  }[kind]||"";
  openSheet("tpl-chart-fullscreen",node=>{node.querySelector("#chartFullscreenTitle").textContent=ndTitle||"Come leggere il grafico";if(ndTitle)node.classList.add("nd-info-sheet");node.querySelector("#chartFullscreenHelp").hidden=true;node.querySelector("#chartFullscreenBody").innerHTML=`<div class="chart-info-card">${escapeHtml(text)}</div>`;});
}
/* v1.4.0 — Un'unica sezione per categorie, macrocategorie e struttura. */
function openCategoriesHub(startMode){
  openSheet("tpl-categories-hub", (node)=>{
    let mode=startMode||"categories";
    const addBtn=node.querySelector("#hubAddBtn");
    const labels={categories:"Aggiungi categoria",macro:"Aggiungi macrocategoria"};
    function setMode(m){
      mode=m;
      node.querySelectorAll("[data-hub]").forEach(b=>{const on=b.dataset.hub===m;b.classList.toggle("active",on);b.setAttribute("aria-selected",on?"true":"false");});
      node.querySelectorAll("[data-hub-pane]").forEach(p=>p.hidden=p.dataset.hubPane!==m);
      addBtn.hidden=(m==="graph");
      if(labels[m]) addBtn.setAttribute("aria-label",labels[m]);
      if(m==="categories") renderCategories();
      else renderCategoryGraph();
    }
    node.querySelectorAll("[data-hub]").forEach(b=>b.addEventListener("click",()=>setMode(b.dataset.hub)));
    addBtn.addEventListener("click",()=>openCategoryForm(null));
    node.querySelector("#hubReorderBtn")?.addEventListener("click",e=>{ const on=!node.classList.contains("reordering"); node.classList.toggle("reordering",on); e.currentTarget.textContent=on?"Fine":"Riordina"; });
    setMode(mode);
  });
}
document.getElementById("openCategoriesHubBtn").addEventListener("click",()=>openCategoriesHub("categories"));

/* ---------------- Category form ---------------- */
function openCategoryForm(categoryId){
  const editing = !!categoryId;
  const cat = editing ? state.categories.find(c=>c.id===categoryId) : null;

  openSheet("tpl-category-form", (node, close)=>{
    node.querySelector("#categoryFormTitle").textContent = editing ? "Modifica categoria" : "Nuova categoria";
    const nameInput = node.querySelector("#categoryNameInput");
    const budgetInput = node.querySelector("#categoryBudgetInput");
    const emojiRow = node.querySelector("#categoryEmojiRow");
    const colorRow = node.querySelector("#categoryColorRow");
    const kindToggle = node.querySelector("#categoryKindToggle");
    const macroChips = node.querySelector("#categoryMacroChips");
    const deleteBtn = node.querySelector("#deleteCategoryBtn");

    let chosenEmoji = cat?.emoji || EMOJIS[0];
    let chosenColor = cat?.color || PALETTE[0];
    let chosenKind = cat?.kind || "expense";
    let chosenMacroId = cat?.macroCategoryId || null;

    nameInput.value = cat?.name || "";
    budgetInput.value = cat?.budget ? String(cat.budget).replace(".",",") : "";

    function renderMacroChips(){
      macroChips.innerHTML = "";
      const noneChip = document.createElement("button");
      noneChip.className = "chip" + (!chosenMacroId ? " active":"");
      noneChip.textContent = "Nessuna";
      noneChip.addEventListener("click", ()=>{ chosenMacroId=null; renderMacroChips(); });
      macroChips.appendChild(noneChip);
      state.macroCategories.filter(m=>m.kind===chosenKind).forEach(m=>{
        const chip = document.createElement("button");
        chip.className = "chip" + (chosenMacroId===m.id ? " active":"");
        chip.innerHTML = `<span class="em">${escapeHtml(m.emoji)}</span>${escapeHtml(m.name)}`;
        chip.addEventListener("click", ()=>{ chosenMacroId=m.id; renderMacroChips(); });
        macroChips.appendChild(chip);
      });
    }
    renderMacroChips();

    kindToggle.querySelectorAll(".type-opt").forEach(opt=>{
      opt.classList.toggle("active", opt.dataset.kind===chosenKind);
      opt.addEventListener("click", ()=>{
        chosenKind = opt.dataset.kind;
        if(chosenMacroId && state.macroCategories.find(m=>m.id===chosenMacroId)?.kind!==chosenKind) chosenMacroId=null;
        kindToggle.querySelectorAll(".type-opt").forEach(o=>o.classList.remove("active"));
        opt.classList.add("active");
        renderMacroChips();
      });
    });

    buildEmojiField(emojiRow, chosenEmoji, v=>{ chosenEmoji=v; });

    PALETTE.forEach(color=>{
      const sw = document.createElement("button");
      sw.className = "color-swatch" + (color===chosenColor?" active":"");
      sw.style.background = color;
      sw.addEventListener("click", ()=>{
        chosenColor = color;
        colorRow.querySelectorAll(".color-swatch").forEach(s=>s.classList.remove("active"));
        sw.classList.add("active");
      });
      colorRow.appendChild(sw);
    });

    if(editing) deleteBtn.hidden = false;
    deleteBtn.addEventListener("click", async ()=>{
      if(!await askConfirm("Eliminare questa categoria? I movimenti collegati resteranno ma senza categoria.")) return;
      markDeleted(categoryId);
      state.categories = state.categories.filter(c=>c.id!==categoryId);
      persist(); renderAll(); close();
    });

    node.querySelector("#saveCategoryBtn").addEventListener("click", ()=>{
      const name = nameInput.value.trim();
      if(!name){ nameInput.focus(); return; }
      const budget = budgetInput.value.trim() ? parseAmount(budgetInput.value) : null;
      if(editing){
        cat.name=name; cat.emoji=chosenEmoji; cat.color=chosenColor; cat.kind=chosenKind; cat.budget=budget; cat.macroCategoryId=chosenMacroId;
      } else {
        state.categories.push({ id: uid(), name, emoji: chosenEmoji, color: chosenColor, kind: chosenKind, budget, macroCategoryId: chosenMacroId });
      }
      persist(); renderAll(); close();
    });
  });
}
/* ---------------- Recurring form ---------------- */
function openRecurringForm(recurringId,prefill=null){
  const editing = !!recurringId;
  const rec = editing ? state.recurring.find(r=>r.id===recurringId) : (prefill||null);
  let rType = rec?.type || "expense";
  let rCat = rec?.categoryId || null;
  let rAcc = rec?.accountId || defaultPayerId();
  let rFreq = rec?.freq || "monthly";

  openSheet("tpl-recurring-form", (node, close)=>{
    node.querySelector("#recurringFormTitle").textContent = editing ? "Modifica spesa fissa" : "Nuova spesa fissa";
    const nameInput = node.querySelector("#recurringNameInput");
    const amountInput = node.querySelector("#recurringAmountInput");
    const dateInput = node.querySelector("#recurringDateInput");
    const noteInput = node.querySelector("#recurringNoteInput");
    const typeToggle = node.querySelector("#recurringTypeToggle");
    const freqSelect = node.querySelector("#recurringFreqSelect");
    const catChips = node.querySelector("#recurringCategoryChips");
    const accChips = node.querySelector("#recurringAccountChips");
    const deleteBtn = node.querySelector("#deleteRecurringBtn");
    const activeInput=node.querySelector("#recurringActiveInput"), endDateInput=node.querySelector("#recurringEndDateInput");
    const durationMode=node.querySelector("#recurringDurationMode"), occurrencesWrap=node.querySelector("#recurringOccurrencesWrap"), occurrencesInput=node.querySelector("#recurringOccurrencesInput"), endDateWrap=node.querySelector("#recurringEndDateWrap");

    nameInput.value = rec?.name || "";
    amountInput.value = rec ? String(rec.amount).replace(".",",") : "";
    autoGrowAmountInput(amountInput);
    noteInput.value = rec?.note || "";
    dateInput.value = rec?.startDate || todayISO();
    freqSelect.value = rFreq;
    activeInput.checked=rec?.active!==false;
    { const sw=node.querySelector("#recurringActiveSwitch");
      if(sw){ const paint=()=>{ sw.classList.toggle("on",activeInput.checked); sw.setAttribute("aria-pressed",String(activeInput.checked)); sw.querySelector("small").textContent=activeInput.checked?"Spegnila per metterla in pausa senza eliminarla":"In pausa: non viene registrata finché non la riaccendi"; };
        sw.addEventListener("click",()=>{ activeInput.checked=!activeInput.checked; paint(); }); paint(); } }
    endDateInput.value=rec?.endDate || "";
    occurrencesInput.value=rec?.maxOccurrences ? String(rec.maxOccurrences) : "";
    durationMode.value=rec?.maxOccurrences ? "count" : (rec?.endDate ? "date" : "unlimited");
    function renderDurationFields(){
      occurrencesWrap.hidden=durationMode.value!=="count";
      endDateWrap.hidden=durationMode.value!=="date";
    }
    durationMode.addEventListener("change",renderDurationFields);
    renderDurationFields();

    function renderCatChips(){
      renderCategoryPicker(catChips, rType, ()=>rCat, id=>{ rCat=id; });
    }
    function renderAccChips(){
      accChips.innerHTML = "";
      state.accounts.forEach(a=>{
        const chip = document.createElement("button");
        chip.className = "chip" + (rAcc===a.id?" active":"");
        chip.innerHTML = `<span class="em">●</span>${escapeHtml(a.name)}`;
        chip.querySelector(".em").style.color = safeColor(a.color);
        chip.addEventListener("click", ()=>{ rAcc=a.id; renderAccChips(); });
        accChips.appendChild(chip);
      });
      if(!rAcc) rAcc = state.accounts[0]?.id || null;
    }

    typeToggle.querySelectorAll(".type-opt").forEach(opt=>{
      opt.classList.toggle("active", opt.dataset.type===rType);
      opt.addEventListener("click", ()=>{
        typeToggle.querySelectorAll(".type-opt").forEach(o=>o.classList.remove("active"));
        opt.classList.add("active");
        rType = opt.dataset.type; rCat=null;
        catChips._activeMacro = null;
        renderCatChips();
      });
    });
    freqSelect.addEventListener("change", ()=>{ rFreq=freqSelect.value; });

    renderCatChips();
    renderAccChips();
    const split=mountSplitPicker(node, accChips.closest(".field-row"), {account:()=>rAcc, type:()=>rType, amount:()=>parseAmount(amountInput.value), initial:rec?.split, initialGroup:rec?.groupId,
      setAccount:id=>{ rAcc=id; }, accRow:accChips.closest(".field-row"), onAccount:()=>renderAccChips()});

    if(editing) deleteBtn.hidden = false;
    deleteBtn.addEventListener("click", async ()=>{
      if(!await askConfirm("Eliminare questo movimento ricorrente? Sarà rimosso anche dalle prossime pianificate.")) return;
      moveToTrash("recurring",rec); const deleted=state.trash[0]?.id; removeRecurring(recurringId);
      persist(); renderAll(); close(); if(deleted) showUndo("Ricorrente eliminato",deleted);
    });

    node.querySelector("#saveRecurringBtn").addEventListener("click", ()=>{
      const name = nameInput.value.trim();
      const amount = parseAmount(amountInput.value);
      const startDate = dateInput.value || todayISO();
      const duration=durationMode.value;
      const parsedOccurrences=parseInt(occurrencesInput.value||"",10);
      const maxOccurrences=duration==="count" && Number.isFinite(parsedOccurrences) && parsedOccurrences>0 ? parsedOccurrences : null;
      const endDate=duration==="date" ? (endDateInput.value||"") : "";
      const missing=[];if(!name) missing.push("nome");if(amount<=0) missing.push("importo");if(!rCat) missing.push("categoria");if(!rAcc) missing.push("conto");if(!dateInput.value) missing.push("data");if(duration==="count"&&!maxOccurrences) missing.push("numero rate");if(duration==="date"&&!endDate) missing.push("data fine");
      if(missing.length){showToast("Inserisci: "+missing.join(", "));return;}
      if(endDate && endDate<startDate){showToast("La data di fine deve essere successiva alla prima data");return;}
      if(editing){
        rec.name=name; rec.amount=amount; rec.type=rType; rec.categoryId=rCat; rec.accountId=rAcc;
        rec.freq=rFreq; rec.startDate=startDate; rec.note=noteInput.value.trim(); rec.active=activeInput.checked; rec.endDate=endDate; rec.maxOccurrences=maxOccurrences; rec.split=split.get(); rec.groupId=split.getGroup();
        refreshRecurringTransactions(rec.id);
      } else {
        state.recurring.push({
          id: uid(), name, amount, type: rType, categoryId: rCat, accountId: rAcc,
          freq: rFreq, startDate, note: noteInput.value.trim(), nextDate: startDate, active:activeInput.checked, endDate, maxOccurrences, split:split.get(), groupId:split.getGroup(),
        });
      }
      if(!editing) generateRecurringTransactions(false);
      persist(); renderAll(); close();
      if(!editing && activeInput.checked && startDate===todayISO()) showToast("Ricorrente registrato anche nei Movimenti di oggi");
    });
  });
}


/* ---------------- Calendario spese ---------------- */
let calYear, calMonth;
/* Noi Due: il calendario mostra chi ha pagato ogni giorno (pallini nei colori delle persone)
   e il totale speso; niente ricorrenti o pianificate. */
function buildCalendarDayInfo(y,m){
  const prefix=`${y}-${pad2(m+1)}`, info={};
  state.transactions.forEach(t=>{
    if(!t.date.startsWith(prefix) || t.isBalanceAdjustment) return;
    const d=info[t.date]||(info[t.date]={a:false,b:false,joint:false,settle:false,total:0});
    if(t.type==="transfer"){ if(isCoupleSettle(t)) d.settle=true; return; }
    const o=accOwner(t.accountId); d[o==="a"||o==="b"?o:"joint"]=true;
    if(t.type==="expense") d.total+=t.amount;
  });
  return info;
}
function renderCalendarGrid(node){
  node.querySelector("#calMonthLabel").textContent = `${MESI[calMonth]} ${calYear}`;
  const grid = node.querySelector("#calendarGrid");
  grid.innerHTML = "";
  const firstDay = new Date(calYear, calMonth, 1).getDay();
  const leadBlanks = (firstDay+6)%7;
  const daysInMonth = new Date(calYear, calMonth+1, 0).getDate();
  const info = buildCalendarDayInfo(calYear, calMonth);
  const todayStr = todayISO();
  for(let i=0;i<leadBlanks;i++){ const blank=document.createElement("div"); blank.className="calendar-cell empty"; grid.appendChild(blank); }
  let monthTotal=0;
  for(let d=1; d<=daysInMonth; d++){
    const iso = `${calYear}-${pad2(calMonth+1)}-${pad2(d)}`;
    const di = info[iso];
    const cell = document.createElement("button");
    cell.className = "calendar-cell nd-cal" + (iso===todayStr ? " today" : "") + (di ? " has-real":"");
    let dots="";
    if(di){
      monthTotal+=di.total;
      if(di.a) dots+=`<span class="cal-dot" style="background:${safeColor(personColor("a"))}"></span>`;
      if(di.b) dots+=`<span class="cal-dot" style="background:${safeColor(personColor("b"))}"></span>`;
      if(di.joint) dots+=`<span class="cal-dot" style="background:${safeColor(personColor("joint"))}"></span>`;
      if(di.settle) dots+=`<span class="cal-dot settle">🤝</span>`;
    }
    const amt=di&&di.total>0?`<span class="cal-amt">${balancesHidden?"••":Math.round(di.total)}</span>`:"";
    cell.innerHTML = `<span class="cal-day-num">${d}</span>${amt}<span class="cal-dots">${dots}</span>`;
    cell.setAttribute("aria-label",`${d} ${MESI[calMonth]}${di?`: spesi ${fmt(di.total)}`:""}`);
    cell.addEventListener("click", ()=> openDayDetail(iso));
    grid.appendChild(cell);
  }
  padCalendarGrid(grid,leadBlanks,daysInMonth);
  const leg=node.querySelector("#calLegend");
  if(leg) leg.innerHTML=["a","b","joint"].map(k=>`<span class="cal-leg-item"><span class="dot" style="background:${safeColor(personColor(k))}"></span>${escapeHtml(personName(k))}</span>`).join("")+`<span class="cal-leg-item">🤝 Rimborso</span>`;
  const tot=node.querySelector("#calMonthTotal");
  if(tot) tot.textContent=monthTotal>0?`Spese di ${MESI[calMonth].toLowerCase()}: ${balancesHidden?"••••":fmt(monthTotal)} · tocca un giorno per i dettagli`:"Nessuna spesa in questo mese.";
}
function openCalendar(){
  calYear = viewYear; calMonth = viewMonth;
  let level="days";
  openSheet("tpl-calendar", (node)=>{
    const label=node.querySelector("#calMonthLabel"), months=node.querySelector("#calMonths");
    const grid=node.querySelector("#calendarGrid"), weekdays=node.querySelector(".calendar-weekdays");
    // v1.7.0: toccando il mese si vedono i 12 mesi per spostarsi velocemente; toccando un giorno se ne vedono i movimenti.
    function paint(){
      if(level!=="days"){
        label.innerHTML=level==="months"?`${calYear} <span class="pp-caret">▾</span>`:`Scegli l'anno`;
        grid.hidden=true; if(weekdays) weekdays.hidden=true; months.hidden=false; months.classList.toggle("is-years",level==="years");
        if(level==="months") renderMonthsGrid(months,calYear,calYear,calMonth,(m)=>{calMonth=m;level="days";paint();});
        else renderYearsGrid(months,calYear,(y)=>{calYear=y;level="months";paint();});
      }else{
        grid.hidden=false; if(weekdays) weekdays.hidden=false; months.hidden=true;
        renderCalendarGrid(node);
        label.innerHTML=`${MESI[calMonth]} ${calYear} <span class="pp-caret">▾</span>`;
        node.style.setProperty("--pp-h",Math.round(grid.getBoundingClientRect().bottom-(weekdays||grid).getBoundingClientRect().top)+"px");
      }
    }
    label.addEventListener("click",()=>{level=level==="days"?"months":level==="months"?"years":"months";paint();});
    node.querySelector("#calPrevMonth").addEventListener("click", ()=>{
      if(level!=="days") calYear--; else { calMonth--; if(calMonth<0){ calMonth=11; calYear--; } }
      paint();
    });
    node.querySelector("#calNextMonth").addEventListener("click", ()=>{
      if(level!=="days") calYear++; else { calMonth++; if(calMonth>11){ calMonth=0; calYear++; } }
      paint();
    });
    paint();
  });
}
/* v1.7.0 — Il pulsante calendario sta nella barra del periodo della Home (vista generale di tutti i movimenti). */
/* v1.19.0 — Un solo calendario: quello che si apre toccando il titolo (colori per persona, cassa comune,
   rimborsi e spesa del giorno). Il pulsante 📅 in alto a destra non c'è più. */
(function hideCalendarBtn(){ const b=document.getElementById("openCalendarBtn"); if(b){ b.hidden=true; b.style.setProperty("display","none","important"); } })();
(function moveCalendarBtn(){
  return;
  const btn=document.getElementById("openCalendarBtn"), bar=document.querySelector(".topbar");
  if(btn && bar){ bar.appendChild(btn); btn.classList.add("topbar-cal-btn"); btn.setAttribute("aria-label","Calendario dei movimenti"); btn.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M4 10h16M9 3v4M15 3v4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><circle cx="9" cy="14.5" r="1.2" fill="currentColor"/><circle cx="15" cy="14.5" r="1.2" fill="currentColor"/></svg>'; }
})();
document.getElementById("openCalendarBtn").addEventListener("click", openCalendar);

function openDayDetail(iso){
  const d = new Date(iso+"T00:00:00");
  openSheet("tpl-day-detail", (node)=>{
    node.querySelector("#dayDetailTitle").textContent = `Movimenti — ${d.getDate()} ${MESI[d.getMonth()]} ${d.getFullYear()}`;
    const all = state.transactions.filter(t=>t.date===iso).sort((a,b)=> a.date.localeCompare(b.date));
    renderTxRows(node.querySelector("#dayDetailList"), all);
    node.querySelector("#dayDetailEmptyHint").hidden = all.length>0;
  });
}

/* ---------------- Backup / export / import / reset ---------------- */
function csvCell(value){
  const text=String(value ?? "");
  return /[;"\n\r]/.test(text) ? `"${text.replace(/"/g,'""')}"` : text;
}
/* v1.50.0 — CSV pensato per la coppia (prima le colonne erano quelle di Bilancio: conto, macrocategoria sempre vuota…).
   Colonne: Data, Nome, Categoria, Gruppo, Pagato da, Divisione, Quota di ciascuno, Importo, Nota, Tipo. */
function exportTransactionsCsv(){
  const cats=categoriesById(), grs=groupsById();
  const nA=personName("a"), nB=personName("b"), money=v=>Number(v||0).toFixed(2).replace(".",",");
  const payer=id=>{ const o=accOwner(id); return o==="a"||o==="b"?personName(o):"Cassa comune"; };
  const rows=[["Data","Nome","Categoria","Gruppo","Pagato da","Divisione",`Quota ${nA}`,`Quota ${nB}`,"Importo","Nota","Tipo"]];
  state.transactions.slice().sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id)).forEach(t=>{
    const cat=cats[t.categoryId], owner=accOwner(t.accountId), transfer=t.type==="transfer";
    let qa="", qb="";
    if(!transfer&&!t.isBalanceAdjustment&&(owner==="a"||owner==="b")){ const sA=splitShareA(t.split,owner,t.type,t.groupId); qa=money(t.amount*sA); qb=money(t.amount*(1-sA)); }
    const g=transfer?(t.settleAlloc?"Tutti i gruppi":grs[groupOf(t)]?.name||""):(grs[groupOf(t)]?.name||"");
    rows.push([
      t.date,
      transfer?(isCoupleSettle(t)?`${payer(t.accountId)} → ${payer(t.toAccountId)}`:(t.name||"")):(t.name||""),
      cat?.name||"",
      g,
      payer(t.accountId),
      transfer?"":splitLabel(t),
      qa, qb,
      money(t.amount),
      t.note||"",
      transfer?(isCoupleSettle(t)?"Rimborso":t.atm?"Prelievo":"Trasferimento"):t.type==="income"?"Entrata":(t.recurringId?"Spesa fissa":"Spesa")
    ]);
  });
  const csv="\ufeff"+rows.map(row=>row.map(csvCell).join(";")).join("\r\n");
  const blob=new Blob([csv],{type:"text/csv;charset=utf-8"});
  const url=URL.createObjectURL(blob),a=document.createElement("a"),d=new Date();
  a.href=url;a.download=`noidue-movimenti-${d.getFullYear()}${pad2(d.getMonth()+1)}${pad2(d.getDate())}.csv`;
  document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);
  showToast("CSV esportato correttamente");
}
document.getElementById("exportCsvBtn")?.addEventListener("click",exportTransactionsCsv);
/* Noi Due 1.3.0 — Esporta/condividi e importa con scelta: unisci, usa il backup o tieni questo telefono. */
const PRE_IMPORT_KEY="noidue_pre_import";
function backupFileName(){ const d=new Date(); return `noidue-backup-${d.getFullYear()}${pad2(d.getMonth()+1)}${pad2(d.getDate())}-${pad2(d.getHours())}${pad2(d.getMinutes())}.json`; }
async function exportBackup(){
  const json=JSON.stringify({...stateWithPhotos(state),exportedAt:new Date().toISOString()},null,2);
  const name=backupFileName();
  const done=()=>{ safeSetLocalStorage("noidue_last_backup",new Date().toISOString(),{notify:false}); renderAll(); };
  try{
    const file=new File([json],name,{type:"application/json"});
    if(navigator.canShare && navigator.canShare({files:[file]})){
      await navigator.share({files:[file],title:"Backup Noi Due"});
      done(); showToast("Backup condiviso"); return;
    }
  }catch(err){ if(err?.name==="AbortError") return; }
  const url=URL.createObjectURL(new Blob([json],{type:"application/json"}));
  const a=document.createElement("a"); a.href=url; a.download=name;
  document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
  done(); showToast("Backup esportato correttamente");
}
document.getElementById("exportBtn").addEventListener("click",exportBackup);

const normName=s=>String(s||"").trim().toLowerCase();
/* Allinea il backup a questo telefono prima di confrontarlo:
   - se le due persone sono invertite (Marco è "persona 2" nel backup) le scambia;
   - conti, categorie, gruppi e liste con lo stesso nome diventano lo stesso elemento. */
function alignBackup(local,inc){
  const la=normName(local.couple?.a?.name), lb=normName(local.couple?.b?.name);
  const ia=normName(inc.couple?.a?.name), ib=normName(inc.couple?.b?.name);
  if(la&&lb&&la!==lb&&ia===lb&&ib===la){
    inc.couple={...inc.couple,a:inc.couple.b,b:inc.couple.a};
    inc.accounts.forEach(a=>{ if(a.owner==="a") a.owner="b"; else if(a.owner==="b") a.owner="a"; });
    (inc.lists||[]).forEach(l=>(l.items||[]).forEach(i=>{ if(i.addedBy==="a") i.addedBy="b"; else if(i.addedBy==="b") i.addedBy="a"; if(i.forWhom==="a") i.forWhom="b"; else if(i.forWhom==="b") i.forWhom="a"; }));
    [...inc.transactions,...inc.recurring,...inc.planned].forEach(t=>{ if(t.split&&Number.isFinite(Number(t.split.pctA))) t.split.pctA=100-Number(t.split.pctA); if(t.settleAlloc) Object.keys(t.settleAlloc).forEach(k=>{ t.settleAlloc[k]=-t.settleAlloc[k]; }); });
  }
  const map={};
  const match=(locArr,incArr,key)=>{
    const ids=new Set(locArr.map(x=>x.id));
    incArr.forEach(x=>{ if(ids.has(x.id)) return; const twin=locArr.find(y=>key(y)===key(x)); if(twin) map[x.id]=twin.id; });
  };
  match(local.accounts,inc.accounts,x=>normName(x.name));
  match(local.macroCategories,inc.macroCategories,x=>x.kind+"|"+normName(x.name));
  match(local.categories,inc.categories,x=>x.kind+"|"+normName(x.name));
  match(local.groups||[],inc.groups||[],x=>normName(x.name));
  match(local.lists||[],inc.lists||[],x=>normName(x.name));
  const m=id=>id!=null&&map[id]?map[id]:id;
  ["accounts","macroCategories","categories","groups","lists"].forEach(k=>(inc[k]||[]).forEach(x=>{ x.id=m(x.id); }));
  inc.categories.forEach(c=>{ c.macroCategoryId=m(c.macroCategoryId); });
  [...inc.transactions,...inc.recurring,...inc.planned].forEach(t=>{
    t.accountId=m(t.accountId); t.toAccountId=m(t.toAccountId); t.categoryId=m(t.categoryId); t.groupId=m(t.groupId);
    if(t.settleAlloc) t.settleAlloc=Object.fromEntries(Object.entries(t.settleAlloc).map(([k,v])=>[m(k),v]));
  });
  (inc.lists||[]).forEach(l=>{ l.groupId=m(l.groupId); });
  if(inc.mainAccountId) inc.mainAccountId=m(inc.mainAccountId);
  // Dopo l'allineamento possono esserci doppioni con lo stesso id: tiene il primo.
  ["accounts","macroCategories","categories","groups","lists"].forEach(k=>{ const seen=new Set(); inc[k]=(inc[k]||[]).filter(x=>!seen.has(x.id)&&seen.add(x.id)); });
  return inc;
}
function compareById(a,b){
  const A=new Map(a.map(x=>[x.id,JSON.stringify(x)])), B=new Map(b.map(x=>[x.id,JSON.stringify(x)]));
  let onlyA=0,onlyB=0,diff=0;
  A.forEach((v,k)=>{ if(!B.has(k)) onlyA++; else if(B.get(k)!==v) diff++; });
  B.forEach((v,k)=>{ if(!A.has(k)) onlyB++; });
  return {onlyA,onlyB,diff};
}
/* v1.50.0 — Unione a tre vie (B2). Prima, quando tutti e due i telefoni avevano modifiche non inviate, per ogni
   elemento vinceva la copia intera del documento salvato per ultimo: se Gaetano spuntava "Latte" e Ilaria subito dopo
   "Pane", la spunta di Gaetano spariva. Ora si confronta ogni elemento con la "base", cioè l'ultima versione su cui i
   due telefoni erano d'accordo (la tiene suite.js dopo ogni sincronizzazione):
   - cambiato solo da una parte → vince quella parte;
   - cambiato da tutte e due → campo per campo; solo se lo stesso campo è cambiato da tutte e due vince la copia
     più recente (come prima).
   Nessun campo nuovo nei dati: i telefoni con la versione precedente continuano a funzionare come prima.
   Senza base (prima sincronizzazione, importazione di un backup) il comportamento è quello di prima. */
function stableStr(x){
  if(x===undefined) return "u";
  if(x===null||typeof x!=="object") return JSON.stringify(x);
  if(Array.isArray(x)) return "["+x.map(stableStr).join(",")+"]";
  return "{"+Object.keys(x).filter(k=>x[k]!==undefined).sort().map(k=>JSON.stringify(k)+":"+stableStr(x[k])).join(",")+"}";
}
function merge3(f,s,b,skip){
  // f = copia che perde sui conflitti, s = copia che vince, b = base (o undefined)
  if(!f) return s; if(!s) return f;
  const fs=stableStr(f), ss=stableStr(s);
  if(fs===ss || !b) return s;
  const bs=stableStr(b);
  if(fs===bs) return s;      // cambiato solo in s
  if(ss===bs) return f;      // cambiato solo in f
  const out={}, keys=new Set([...Object.keys(f),...Object.keys(s),...Object.keys(b)]);
  keys.forEach(k=>{
    if(skip&&skip.has(k)){ if(s[k]!==undefined) out[k]=s[k]; else if(f[k]!==undefined) out[k]=f[k]; return; }
    const fv=stableStr(f[k]), sv=stableStr(s[k]), bv=stableStr(b[k]);
    const v = fv===sv ? s[k] : fv===bv ? s[k] : sv===bv ? f[k] : s[k];
    if(v!==undefined) out[k]=v;
  });
  return out;
}
function restoredWins(restored,tomb,id){
  const r=restored&&restored[id]; if(typeof r!=="string"||r[0]==="-") return false;
  const d=new Date(r); if(isNaN(d)) return false;
  return `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`>=String(tomb[id]||"");
}
function mergeRestored(a,b){
  const out={}, ts=v=>Date.parse(String(v||"").replace(/^-/,""))||0;
  [a,b].forEach(m=>Object.entries(m&&typeof m==="object"?m:{}).forEach(([k,v])=>{ if(typeof v==="string"&&(ts(v)>ts(out[k])||(ts(v)===ts(out[k])&&(out[k]==null||v[0]==="-")))) out[k]=v; })); /* a parità di ora vince la nuova eliminazione */
  return out;
}
function mergeStates(local,inc,prefer,opts={}){
  const base=opts.base||null;
  const tomb={...(local.deleted||{}),...(inc.deleted||{})};
  const restored=mergeRestored(local.restored,inc.restored);
  // v1.50.0 — le voci di cestino già ripristinate (segnate come eliminate) non contano più
  const trashIds=new Set([...(local.trash||[]),...(inc.trash||[])].filter(e=>e&&!tomb[e.id]).map(e=>e?.data?.id).filter(Boolean));
  const gone=id=>(!!tomb[id]&&!restoredWins(restored,tomb,id))||trashIds.has(id);
  const [first,second]=prefer==="local"?[inc,local]:[local,inc]; // second vince sui doppioni
  const idx=arr=>{ const m=new Map(); (arr||[]).forEach(x=>{ if(x&&x.id!=null) m.set(x.id,x); }); return m; };
  const baseIdx={}; ["accounts","macroCategories","categories","groups","recurring","planned","transactions","lists"].forEach(k=>{ baseIdx[k]=idx(base&&base[k]); });
  const baseItems=idx(base?(base.lists||[]).flatMap(l=>l.items||[]):[]);
  const mergeArr=(a=[],b=[],{keepGone=false,bIdx=null}={})=>{ const mp=new Map(); a.forEach(x=>mp.set(x.id,x)); b.forEach(x=>{ const p=mp.get(x.id); mp.set(x.id,p&&bIdx?merge3(p,x,bIdx.get(x.id)):x); }); return [...mp.values()].filter(x=>keepGone||!gone(x.id)); };
  const out={...first,...second};
  ["accounts","macroCategories","categories","groups","recurring","planned","transactions"].forEach(k=>{ out[k]=mergeArr(first[k],second[k],{bIdx:base?baseIdx[k]:null}); });
  out.trash=mergeArr(first.trash,second.trash,{keepGone:true}).filter(e=>!tomb[e.id]).sort((x,y)=>String(y.deletedAt).localeCompare(String(x.deletedAt)));
  const lists=new Map(), LIST_PARTS=new Set(["items","purchases","doneLog","trash"]);
  (first.lists||[]).forEach(l=>lists.set(l.id,{...l,items:[...(l.items||[])]}));
  (second.lists||[]).forEach(l=>{ const prev=lists.get(l.id); const meta=prev&&base?merge3(prev,l,baseIdx.lists.get(l.id),LIST_PARTS):l; lists.set(l.id,{...(prev||{}),...meta,items:mergeArr(prev?.items||[],l.items||[],{bIdx:base?baseItems:null}),

    // v1.19.0 — acquisti e cestino delle liste: si sommano quelli dei due telefoni.
    purchases:mergeArr(prev?.purchases||[],l.purchases||[]).sort((a,b)=>String(a.at).localeCompare(String(b.at))), // v1.51.0 — F10: il limite lo applica foldPurchases più sotto
    doneLog:mergeArr(prev?.doneLog||[],l.doneLog||[]).sort((a,b)=>String(a.at).localeCompare(String(b.at))).slice(-LOG_MAX),
    trash:mergeArr(prev?.trash||[],l.trash||[]).sort((a,b)=>String(b.deletedAt).localeCompare(String(a.deletedAt))).slice(0,200)}); });
  // Stessa cosa aggiunta da tutti e due (es. "Latte" ancora da comprare): resta una volta sola.
  out.lists=[...lists.values()].filter(l=>!gone(l.id)).map(l=>{ const seenText=new Set(); return {...l,items:l.items.filter(i=>!gone(i.id)).filter(i=>{ if(i.done) return true; const k=normName(i.text); if(seenText.has(k)) return false; seenText.add(k); return true; })}; });
  // Ricorrenti e pianificate generate su entrambi i telefoni: una sola per data.
  const preferIds=new Set((second.transactions||[]).map(t=>t.id)), seen=new Map();
  out.transactions.forEach(t=>{ const key=t.recurringId?`r|${t.recurringId}|${t.date}`:t.plannedId?`p|${t.plannedId}|${t.date}`:null; if(!key) return; const prev=seen.get(key); if(!prev||(!preferIds.has(prev.id)&&preferIds.has(t.id))) seen.set(key,t); });
  out.transactions=out.transactions.filter(t=>{ const key=t.recurringId?`r|${t.recurringId}|${t.date}`:t.plannedId?`p|${t.plannedId}|${t.date}`:null; return !key||seen.get(key)===t; });
  out.planned=out.planned.filter(p=>!out.transactions.some(t=>t.plannedId===p.id&&t.date===p.date));
  { const seenF=new Set(); out.favorites=[...(second.favorites||[]),...(first.favorites||[])].filter(f=>{ const k=normName(f.text); if(!k||seenF.has(k)||gone(f.id)) return false; seenF.add(k); return true; }); }
  out.deleted=tomb;
  // v1.51.0 — F10: riassunti mensili degli acquisti dei due telefoni, poi il limite dei 1500 acquisti per lista
  { const pa=mergeArchive(local.purchaseArchive,inc.purchaseArchive); if(Object.keys(pa).length) out.purchaseArchive=pa; else delete out.purchaseArchive;
    (out.lists||[]).forEach(l=>{ if(Array.isArray(l.purchases)) foldPurchases(out,l); }); }
  if(Object.keys(restored).length) out.restored=restored;
  { const dt=mergeDieta(local.dieta,inc.dieta); if(dt) out.dieta=dt; else delete out.dieta; } /* 1.54.0 — NF1: scelte della dieta, vince la più recente per pasto */
  out.couple={...(base&&first.couple&&second.couple?merge3(first.couple,second.couple,base.couple):second.couple),lastGroupId:local.couple?.lastGroupId||null};

  out.mainAccountId=out.accounts.some(a=>a.id===local.mainAccountId)?local.mainAccountId:(out.accounts.some(a=>a.id===second.mainAccountId)?second.mainAccountId:null);
  delete out.exportedAt;
  return out;
}
function stateSummary(s){
  const items=(s.lists||[]).reduce((n,l)=>n+(l.items||[]).filter(i=>!i.done).length,0);
  const last=(s.transactions||[]).reduce((m,t)=>t.date>m?t.date:m,"");
  return {tx:(s.transactions||[]).length,groups:(s.groups||[]).length,lists:(s.lists||[]).length,items,last,names:`${s.couple?.a?.name||"Persona 1"} e ${s.couple?.b?.name||"Persona 2"}`};
}
function fmtStamp(iso){ if(!iso) return "data sconosciuta"; const d=new Date(iso); if(isNaN(d)) return "data sconosciuta"; return `${d.getDate()} ${MESI[d.getMonth()].toLowerCase()} ${d.getFullYear()}, ${pad2(d.getHours())}:${pad2(d.getMinutes())}`; }
function applyImported(next,label){
  const previous=state;
  const snapshot=JSON.stringify(previous);
  try{ localStorage.setItem(PRE_IMPORT_KEY,snapshot); }catch(e){ /* spazio insufficiente: si procede senza copia */ }
  state=migrate(next);
  if(!persist()){ state=previous; showToast("Spazio locale insufficiente: importazione non riuscita"); return; }
  renderAll(); renderUndoImport();
  showToast(label);
}
function renderUndoImport(){
  const btn=document.getElementById("undoImportBtn");
  if(btn) btn.hidden=!localStorage.getItem(PRE_IMPORT_KEY);
}
document.getElementById("undoImportBtn")?.addEventListener("click",async()=>{
  const raw=localStorage.getItem(PRE_IMPORT_KEY);
  if(!raw){ renderUndoImport(); return; }
  if(!await askConfirm("Tornare ai dati che c'erano prima dell'ultima importazione? Le modifiche fatte dopo andranno perse.",{ok:"Ripristina"})) return;
  try{ state=migrate(JSON.parse(raw)); persist(); localStorage.removeItem(PRE_IMPORT_KEY); renderAll(); renderUndoImport(); showToast("Dati ripristinati"); }
  catch(e){ showToast("Copia non leggibile"); }
});
function openImportChoice(parsed,fileName){
  const local=stateWithPhotos(state);
  const inc=alignBackup(local,migrate(JSON.parse(JSON.stringify(parsed))));
  openSheet("tpl-import-choice",(node,close)=>{
    const L=stateSummary(local), B=stateSummary(inc);
    node.querySelector("#importFileInfo").textContent=`${fileName||"Backup"} · esportato il ${fmtStamp(parsed.exportedAt||parsed.updatedAt)}`;
    const card=(title,s,stamp)=>`<strong>${title}</strong><span>${escapeHtml(s.names)}</span><span>${s.tx} ${s.tx===1?"movimento":"movimenti"}</span><span>${s.groups} ${s.groups===1?"gruppo":"gruppi"} · ${s.lists} ${s.lists===1?"lista":"liste"}</span><span>${s.items} ${s.items===1?"cosa":"cose"} da comprare</span><span>Ultimo movimento: ${s.last?s.last.split("-").reverse().join("/"):"—"}</span><small>Modificato: ${fmtStamp(stamp)}</small>`;
    node.querySelector("#icLocal").innerHTML=card("Questo telefono",L,local.updatedAt);
    node.querySelector("#icBackup").innerHTML=card("Backup",B,inc.updatedAt||parsed.exportedAt);
    const c=compareById(local.transactions,inc.transactions);
    const parts=[];
    if(c.onlyB) parts.push(`${c.onlyB} ${c.onlyB===1?"movimento":"movimenti"} solo nel backup`);
    if(c.onlyA) parts.push(`${c.onlyA} solo su questo telefono`);
    if(c.diff) parts.push(`${c.diff} ${c.diff===1?"diverso":"diversi"} tra i due`);
    node.querySelector("#importDiff").textContent=parts.length?parts.join(" · ")+".":"I movimenti sono uguali nei due.";
    /* v1.50.0 — I segni di eliminazione durano 180 giorni: unendo un backup più vecchio ricompaiono cose eliminate. */
    { const stamp=Date.parse(parsed.exportedAt||parsed.updatedAt||""), days=isNaN(stamp)?null:Math.floor((Date.now()-stamp)/86400000);
      if(days!=null&&days>180){ const w=document.createElement("p"); w.className="import-old-warn"; w.setAttribute("role","note");
        w.textContent=`⚠️ Questo backup ha ${days} giorni: con “Unisci” possono ricomparire cose eliminate più di 6 mesi fa. Meglio “Sostituisci” oppure “Tieni questo telefono”.`;
        node.querySelector("#importDiff").after(w); } }

    let prefer=(inc.updatedAt||parsed.exportedAt||"")>(local.updatedAt||"")?"backup":"local";
    const toggle=node.querySelector("#importPrefer");
    const paint=()=>toggle.querySelectorAll(".type-opt").forEach(b=>b.classList.toggle("active",b.dataset.prefer===prefer));
    toggle.querySelectorAll(".type-opt").forEach(b=>b.addEventListener("click",()=>{prefer=b.dataset.prefer;paint();}));
    paint();
    node.querySelectorAll("[data-import]").forEach(btn=>btn.addEventListener("click",async()=>{
      const how=btn.dataset.import;
      if(how==="keep"){ close(); showToast("Nessun dato importato"); return; }
      if(how==="replace"){
        if(!await askConfirm("Sostituire tutti i dati di questo telefono con il backup?",{ok:"Sostituisci",danger:true})) return;
        close(); applyImported(parsed,"Backup importato: dati sostituiti"); return;
      }
      close(); applyImported(mergeStates(local,inc,prefer),"Backup unito ai dati di questo telefono");
    }));
  });
}
document.getElementById("importBtn").addEventListener("click", ()=> document.getElementById("importFile").click());
document.getElementById("importFile").addEventListener("change", (e)=>{
  const file = e.target.files[0];
  if(!file) return;
  const reader = new FileReader();
  reader.onload = ()=>{
    try{
      const parsed = JSON.parse(reader.result);
      if(!parsed.accounts || !parsed.categories || !parsed.transactions) throw new Error("formato non valido");
      openImportChoice(parsed,file.name);
    }catch(err){
      showToast("File non valido. Assicurati di selezionare un backup esportato da Noi Due.");
    }
    e.target.value = "";
  };
  reader.readAsText(file);
});
renderUndoImport();

/* v1.50.0 — Azzera con la sincronizzazione attiva: prima si svuotava anche il telefono dell'altra persona senza dirlo
   (o, se aveva modifiche in sospeso, tornava una parte dei dati vecchi). Ora si sceglie:
   - "Azzera per tutti e due": prima una copia automatica, poi tutti gli elementi vengono segnati come eliminati,
     così l'unione con l'altro telefono non li fa ricomparire;
   - "Scollega e azzera solo questo telefono": esce dalla sincronizzazione e svuota solo qui. */
function chooseResetScope(){
  return new Promise(resolve=>{
    if(!window.SuiteSync){ resolve("local"); return; }
    const me=myPerson(), who=me?personName(me==="a"?"b":"a"):"l'altra persona";
    SuiteSync.modal(`<h3>Azzera tutti i dati</h3><p class="suite-modal-text">La sincronizzazione è attiva: i dati sono condivisi con ${escapeHtml(who)}. Cosa vuoi azzerare?</p>
      <div class="reset-scope"><button type="button" class="reset-opt danger" data-scope="both"><b>Azzera per tutti e due</b><small>Prima faccio una copia.</small></button>
      <button type="button" class="reset-opt" data-scope="local"><b>Scollega e azzera solo questo telefono</b><small>L'altro telefono resta com'è.</small></button></div>
      <div class="app-update-actions one"><button type="button" data-suite-close>Annulla</button></div>`,(wrap,close)=>{
      let done=false; const end=v=>{ if(done) return; done=true; close(); resolve(v); };
      wrap.querySelectorAll("[data-scope]").forEach(b=>b.addEventListener("click",()=>end(b.dataset.scope)));
      wrap.querySelector("[data-suite-close]").addEventListener("click",()=>end(null));
      wrap.addEventListener("click",e=>{ if(e.target===wrap) end(null); });
    });
  });
}
document.getElementById("resetBtn").addEventListener("click", async ()=>{
  const synced=!!(window.SuiteSync&&SuiteSync.signedIn&&syncNoiDue);
  let scope="local";
  if(synced){ scope=await chooseResetScope(); if(!scope) return; }
  const msg=scope==="both"?"Elimini movimenti, spese fisse, liste e categorie su questo telefono E su quello dell'altra persona. Continuare?":"Questa azione elimina definitivamente tutti i conti, categorie, movimenti e ricorrenti. Continuare?";
  if(!await askConfirm(msg,{ok:"Continua"})) return;
  if(!await askConfirm("Sei davvero sicuro? L'operazione non è reversibile.",{ok:"Azzera tutto"})) return;
  if(scope==="both"){
    try{ await AutoBackup.save("prima di azzera"); }catch(e){}
    const old=state, ids=[];
    ["transactions","recurring","planned","categories","groups","lists","trash"].forEach(k=>(old[k]||[]).forEach(x=>x&&x.id&&ids.push(x.id)));
    allListItems(old).forEach(i=>ids.push(i.id)); (old.favorites||[]).forEach(f=>f.id&&ids.push(f.id));
    state=seedState(); state.couple={...state.couple,a:old.couple.a,b:old.couple.b,onboarded:true};
    state.deleted={...(old.deleted||{})}; markDeleted(ids);
    sanitizeCouple(state);
  } else {
    if(synced) SuiteSync.signOut("noidue");
    state = seedState();
  }
  persist(); renderAll();
  showToast(scope==="both"?"Dati azzerati su tutti e due i telefoni":"Dati azzerati su questo telefono");
});


document.addEventListener("visibilitychange",()=>{
  if(document.visibilityState!=="visible") return;
  // v1.42.0: le cifre restano visibili di default; non si nascondono più da sole al ritorno sull'app
  generateRecurringTransactions(false);
  renderAll();
});
// v1.51.0 — T5: anche al ritorno dalla cache del browser (iPhone, pagina "congelata") si ridisegna tutto
window.addEventListener("pageshow",e=>{ if(e.persisted){ generateRecurringTransactions(false); renderAll(); } });

/* ---------------- Service worker / aggiornamenti PWA ---------------- */
function showAppUpdatePrompt(registration){
  // Popup al centro: chiede se aggiornare subito. "Più tardi" lo ripropone alla prossima apertura.
  let panel=document.getElementById("appUpdatePrompt");
  if(!panel){
    panel=document.createElement("div");
    panel.id="appUpdatePrompt";
    panel.className="app-update-modal";
    panel.setAttribute("role","dialog");
    panel.setAttribute("aria-modal","true");
    panel.setAttribute("aria-labelledby","appUpdateTitle");
    panel.innerHTML=`
      <div class="app-update-card">
        <div class="app-update-icon" aria-hidden="true">↻</div>
        <h3 id="appUpdateTitle">Nuova versione disponibile</h3>
        <p>Vuoi aggiornare Noi Due adesso? I tuoi dati restano salvati sul telefono.</p>
        <div class="app-update-actions">
          <button type="button" class="app-update-later">Più tardi</button>
          <button type="button" class="app-update-now">Aggiorna</button>
        </div>
      </div>`;
    document.body.appendChild(panel);
  }
  requestAnimationFrame(()=>panel.classList.add("show"));
  const later=panel.querySelector(".app-update-later"), now=panel.querySelector(".app-update-now");
  later.onclick=()=>panel.classList.remove("show");
  now.disabled=false; now.textContent="Aggiorna";
  now.onclick=()=>{
    const waiting=registration.waiting;
    if(!waiting){ window.location.reload(); return; }
    now.disabled=true; now.textContent="Aggiorno…";
    waiting.postMessage({type:"SKIP_WAITING"});
    setTimeout(()=>window.location.reload(),4000);
  };
  setTimeout(()=>now.focus(),200);
}

if("serviceWorker" in navigator){
  let reloadingForUpdate=false;
  navigator.serviceWorker.addEventListener("controllerchange",()=>{
    if(reloadingForUpdate) return;
    reloadingForUpdate=true;
    window.location.reload();
  });

  window.addEventListener("load", async ()=>{
    try{
      const registration=await navigator.serviceWorker.register("sw.js", {updateViaCache:"none"});

      // Se un update era già stato scaricato mentre l'app era chiusa.
      if(registration.waiting && navigator.serviceWorker.controller){
        showAppUpdatePrompt(registration);
      }

      registration.addEventListener("updatefound",()=>{
        const worker=registration.installing;
        if(!worker) return;
        worker.addEventListener("statechange",()=>{
          if(worker.state==="installed" && navigator.serviceWorker.controller){
            showAppUpdatePrompt(registration);
          }
        });
      });

      // Controllo immediato e poi periodico mentre la PWA resta aperta.
      registration.update().catch(()=>{});
      setInterval(()=>registration.update().catch(()=>{}), 60*60*1000);

      // Al ritorno in primo piano controlliamo subito se esiste una nuova versione.
      document.addEventListener("visibilitychange",()=>{
        if(document.visibilityState==="visible") registration.update().catch(()=>{});
      });
    }catch(error){
      console.warn("Service worker non disponibile", error);
    }
  });
}

/* ---------------- Init ---------------- */
const appLoader=document.createElement("div");
appLoader.className="app-loader";
appLoader.innerHTML='<div class="loader-content" role="status" aria-label="Caricamento Noi Due"><div class="loader-money" aria-hidden="true">💑</div><p>Noi Due</p><i></i></div>';
document.body.appendChild(appLoader);

activeView="home";
generateRecurringTransactions(false);
// La Home è già attiva nel markup: forziamo inoltre la sua visibilità sia
// prima sia dopo il primo frame, evitando una Home bianca al rientro dallo splash.
function ensureInitialHome(){
  activeView="home";
  document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.dataset.view==="home"));
  document.querySelectorAll(".tab").forEach(t=>t.classList.toggle("active",t.dataset.view==="home"));
  updateMonthNavVisibility();
  renderHeader();
  renderHome();
}
// Foto: carica quelle in IndexedDB, sposta lì quelle ancora nei dati, elimina quelle non più usate.
PhotoStore.loadAll().then(()=>{
  const before=JSON.stringify(state).length;
  offloadPhotos();
  if(JSON.stringify(state).length!==before) safeSetLocalStorage(STORAGE_KEY, JSON.stringify(state));
  const used=new Set();
  const collect=s=>photoHolders(s).forEach(({o,f})=>{ const p=String(o[f]||""); if(p.startsWith("idb:")) used.add(p.slice(4)); }); // v1.51.0 — anche gli scontrini
  collect(state);
  try{ const pre=localStorage.getItem(PRE_IMPORT_KEY); if(pre) collect(JSON.parse(pre)); }catch(e){}
  PhotoStore.prune(used).catch(()=>{});
  if(typeof listDetailRefresh==="function") listDetailRefresh();
  startupRendered=true; renderAll();
}).catch(()=>startupRender());
/* v1.51.0 — T5: all'avvio l'app si ridisegnava tutta 3 volte (al primo fotogramma, dopo le foto e a 950 ms) più 3 volte la
   Home. Ora il ridisegno completo è uno solo: dopo il caricamento delle foto (o al più tardi a 400 ms, se le foto tardano).
   Restano tutti i ridisegni della Home contro la "Home bianca" su iPhone (subito, al primo fotogramma, a 650 ms e quando
   sparisce la schermata di caricamento) e quelli al ritorno sull'app (visibilitychange e pageshow). */
var startupRendered=false;
function startupRender(){ if(startupRendered) return; startupRendered=true; renderAll(); }
function repaintHomeIfActive(){ if(activeView!=="home") return; try{ renderHeader(); renderHome(); }catch(e){ console.error("home",e); } }
ensureInitialHome();
requestAnimationFrame(()=>{
  ensureInitialHome();
  setTimeout(startupRender,400);
});
setTimeout(()=>{
  ensureInitialHome();
  appLoader.style.opacity="0";
  setTimeout(()=>{appLoader.remove();startupRender();repaintHomeIfActive();},300);
},650);





/* v1.50.0 — Pannelli e tastiera: con un campo attivo dentro un pannello, il pannello si alza sopra la tastiera e non è più
   alto dello spazio visibile (visualViewport), così i pulsanti in fondo non finiscono sotto i tasti. Da provare sull'iPhone. */
(function(){
  const vv=window.visualViewport; if(!vv) return;
  const root=document.documentElement;
  const upd=()=>{
    const a=document.activeElement;
    const inSheet=!!(a&&a.closest&&a.closest("#overlayRoot .sheet")&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName));
    const kb=Math.max(0,Math.round(window.innerHeight-vv.height-vv.offsetTop));
    if(inSheet&&kb>80){ root.classList.add("kb-open"); root.style.setProperty("--kb",kb+"px"); root.style.setProperty("--vvh",Math.round(vv.height)+"px"); }
    else if(root.classList.contains("kb-open")){ root.classList.remove("kb-open"); root.style.removeProperty("--kb"); root.style.removeProperty("--vvh"); }
  };
  vv.addEventListener("resize",upd); vv.addEventListener("scroll",upd);
  document.addEventListener("focusin",()=>setTimeout(upd,60)); document.addEventListener("focusout",()=>setTimeout(upd,150));
})();
// v1.9.2 — La copertura della barra di stato appare solo quando si scorre.

(function(){
  const upd=()=>document.documentElement.classList.toggle("is-scrolled",window.scrollY>4);
  window.addEventListener("scroll",upd,{passive:true}); upd();
})();

/* v1.50.0 — Avviso quando i dati del telefono non si leggevano (vedi load()). */
setTimeout(()=>{
  if(!loadFailed||!window.SuiteSync) return;
  const synced=SuiteSync.signedIn;
  SuiteSync.modal(`<h3>⚠️ Dati non leggibili</h3><p class="suite-modal-text">I dati salvati su questo telefono non si leggono più. Ne ho messo da parte una copia così com'è.</p>
    <p class="suite-modal-text">${synced?"Sto riscaricando i dati dalla sincronizzazione di coppia: aspetta qualche secondo prima di modificare qualcosa.":"Puoi ripristinarli da Altro › Copie automatiche oppure da Altro › Importa backup."}</p>
    <div class="app-update-actions"><button type="button" data-corrupt-dl>Scarica la copia</button><button type="button" class="app-update-now" data-suite-close>Ho capito</button></div>`,(wrap)=>{
    wrap.querySelector("[data-corrupt-dl]").addEventListener("click",()=>{
      const raw=localStorage.getItem(CORRUPT_KEY)||""; if(!raw){ showToast("Copia non disponibile"); return; }
      const url=URL.createObjectURL(new Blob([raw],{type:"text/plain"})); const a=document.createElement("a"); a.href=url; a.download=`noidue-dati-illeggibili-${todayISO()}.txt`;
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url),1000);
    });
  });
},1400);
// Primo avvio: chiede i nomi della coppia una volta sola.

setTimeout(()=>{ if(!loadFailed && !state.couple.onboarded &&
 /^Persona 1$/.test(state.couple.a.name) && /^Persona 2$/.test(state.couple.b.name) && !state.transactions.length){ state.couple.onboarded=true; persist(); openCoupleForm(true); } },900);

/* Promemoria backup comune alle 4 app (30 giorni, al massimo una volta a settimana). */
setTimeout(()=>{ if(window.SuiteBackup) SuiteBackup.maybe({app:"Noi Due",key:"noidue",last:localStorage.getItem("noidue_last_backup"),hasData:state.transactions.length>0||allListItems(state).length>0,onExport:exportBackup}); },3000);

/* v1.11.0 — Sincronizzazione online (Supabase): una sola copia per la coppia, tabella noidue_data.
   Le modifiche dei due telefoni vengono unite con la stessa logica dell'importazione con unione. */
const UPLOADED_KEY="noidue_uploaded_photos";
function uploadedSet(){ try{ return new Set(JSON.parse(localStorage.getItem(UPLOADED_KEY)||"[]")); }catch(e){ return new Set(); } }
function markUploaded(key){ const s=uploadedSet(); s.add(key); safeSetLocalStorage(UPLOADED_KEY,JSON.stringify([...s].slice(-2000)),{notify:false}); }
var syncNoiDue = window.SuiteSync ? SuiteSync.register({
  app:"noidue", name:"Noi Due", scope:"couple",
  editorTag:()=>myPerson(),
  getLocal:()=>state,
  // v1.50.0 — con i dati locali illeggibili (B5) il telefono risulta vuoto finché non ha riscaricato la copia online
  hasLocalData:()=>!loadRecovering&&(state.transactions.length>0||allListItems(state).length>0),
  localUpdatedAt:()=>state.updatedAt||null,
  merge:(local,remote,remoteNewer,base)=>{
    const inc=alignBackup(JSON.parse(JSON.stringify(local)),migrate(JSON.parse(JSON.stringify(remote))));
    // v1.50.0 — base = ultima versione comune ai due telefoni (unione a tre vie, vedi mergeStates)
    let B=null; try{ if(base&&base.accounts&&base.categories) B=alignBackup(JSON.parse(JSON.stringify(local)),migrate(JSON.parse(JSON.stringify(base)))); }catch(e){ B=null; }
    return mergeStates(JSON.parse(JSON.stringify(local)),inc,remoteNewer?"backup":"local",{base:B});
  },
  toast:(m)=>showToast(m),
  noPrune:true,
  setLocal:(data,info)=>{
    const inc=info&&info.merged?data:alignBackup(JSON.parse(JSON.stringify(state)),migrate(JSON.parse(JSON.stringify(data))));
    const beforeItems=new Set(allListItems(state).map(i=>i.id)), beforeTx=new Set(state.transactions.map(t=>t.id));
    const before=state;
    state=migrate(inc); balanceCache.clear(); offloadPhotos();
    if(!(info&&info.restored)) notifyPartnerChanges(beforeItems,beforeTx);
    if(!(info&&info.restored)) try{ logPartnerChanges(before,state); }catch(e){}
    loadRecovering=false; corruptSaved=true; // v1.50.0 — copia online ricevuta: da qui si salva normalmente
    safeSetLocalStorage(STORAGE_KEY, JSON.stringify(state));
    renderAll(); if(typeof listDetailRefresh==="function") listDetailRefresh();
  },
  afterPush:async(S)=>{
    const done=uploadedSet();
    for(const {o,f} of photoHolders(state)){ // v1.51.0 — anche gli scontrini (F8): se lo spazio online non c'è, l'errore si ignora
      const p=String(o[f]||""); if(!p.startsWith("idb:")) continue;
      const key=p.slice(4); if(done.has(key)||!PhotoStore.has(key)) continue;
      const blob=await (await fetch(PhotoStore.data(p))).blob();
      await S.uploadPhoto(`coppia/${S.coupleId}/${key}.jpg`,blob);
      markUploaded(key);
    }
  },
  onPresence:(list)=>{ ndPresence=Array.isArray(list)?list:[]; renderPresenceBanner(); }, // v1.51.0 — F13
  onStatus:(s)=>{ if(s==="ok"||s==="off") loadRecovering=false; if(typeof pushOnSyncStatus==="function") pushOnSyncStatus(); if(typeof renderSyncDot==="function") renderSyncDot(); },
}) : null;

(function(){ const slot=document.getElementById("suiteSyncSlot"); if(slot&&window.SuiteSync) slot.innerHTML=SuiteSync.cardHtml("noidue",{cls:"section-block suite-sync-block",h:"h2"}); })();

/* =========================================================
   v1.50.0 — F2: copie automatiche sul telefono (IndexedDB "noidue_autobackup").
   Una al giorno alla prima apertura (le ultime 7) e una a settimana (le ultime 4), compresse se il telefono lo
   permette. Le foto non ci sono (restano nel telefono). Si ripristinano da Altro › Dati › Copie automatiche.
   ========================================================= */
const AutoBackup=(()=>{
  let dbp=null;
  const ok=!!window.indexedDB;
  function db(){ if(!ok) return Promise.reject(new Error("no idb")); if(!dbp) dbp=new Promise((res,rej)=>{ const r=indexedDB.open("noidue_autobackup",1); r.onupgradeneeded=()=>r.result.createObjectStore("copies"); r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); }); return dbp; }
  function tx(mode,fn){ return db().then(d=>new Promise((res,rej)=>{ const t=d.transaction("copies",mode), st=t.objectStore("copies"); const out=fn(st); t.oncomplete=()=>res(out&&out.result); t.onerror=()=>rej(t.error); t.onabort=()=>rej(t.error); })); }
  async function pack(text){
    if(window.CompressionStream&&window.Response){ try{ const s=new Blob([text]).stream().pipeThrough(new CompressionStream("gzip")); return {gz:true,data:await new Response(s).blob()}; }catch(e){} }
    return {gz:false,data:text};
  }
  async function unpack(v){
    if(v.gz){ const s=v.data.stream().pipeThrough(new DecompressionStream("gzip")); return await new Response(s).text(); }
    return typeof v.data==="string"?v.data:await v.data.text();
  }
  function weekKey(d){ const t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())); const day=t.getUTCDay()||7; t.setUTCDate(t.getUTCDate()+4-day); const y=new Date(Date.UTC(t.getUTCFullYear(),0,1)); return `${t.getUTCFullYear()}-W${pad2(Math.ceil(((t-y)/86400000+1)/7))}`; }
  async function list(){
    const keys=await tx("readonly",st=>st.getAllKeys()); const vals=await tx("readonly",st=>st.getAll());
    return (keys||[]).map((k,i)=>({key:String(k),...vals[i]})).sort((a,b)=>String(b.at).localeCompare(String(a.at)));
  }
  async function save(reason="giornaliera"){
    const text=JSON.stringify(state), p=await pack(text), now=new Date(), s=stateSummary(state);
    const rec={at:now.toISOString(),reason,gz:p.gz,data:p.data,size:text.length,summary:`${s.tx} movimenti · ${s.lists} liste · ${s.items} da comprare/fare`};
    const day="d:"+todayISO(), week="w:"+weekKey(now);
    await tx("readwrite",st=>{ if(reason==="giornaliera"){ st.put(rec,day); st.put(rec,week); } else st.put(rec,"x:"+now.toISOString()); });

    // pulizia: 7 giornaliere, 4 settimanali, 5 manuali (prima di azzera / ripristino)
    const all=await list(), drop=[];
    [["d:",7],["w:",4],["x:",5]].forEach(([p,n])=>all.filter(c=>c.key.startsWith(p)).sort((a,b)=>b.key.localeCompare(a.key)).slice(n).forEach(c=>drop.push(c.key)));
    if(drop.length) await tx("readwrite",st=>{ drop.forEach(k=>st.delete(k)); });
    return rec;
  }
  async function daily(){
    if(!ok||loadFailed) return; // con i dati illeggibili non si sovrascrivono le copie buone
    if(!(state.transactions.length||allListItems(state).length)) return;
    const have=await tx("readonly",st=>st.get("d:"+todayISO())).catch(()=>null);
    if(!have) await save("giornaliera");
  }
  async function read(key){ const v=await tx("readonly",st=>st.get(key)); if(!v) throw new Error("copia non trovata"); return JSON.parse(await unpack(v)); }
  return {get available(){ return ok; }, save, daily, list, read};
})();
setTimeout(()=>{ AutoBackup.daily().catch(e=>console.warn("copia automatica",e)); },4000);
function openAutoBackups(){
  if(!AutoBackup.available){ showToast("Copie automatiche non disponibili su questo browser"); return; }
  if(!window.SuiteSync) return;
  SuiteSync.modal(`<h3>Copie automatiche</h3><p class="suite-modal-text">Una al giorno e una a settimana, solo su questo telefono.</p><div class="autobk-list"><p class="suite-modal-text">Carico…</p></div><div class="app-update-actions"><button type="button" data-suite-close>Chiudi</button><button type="button" class="app-update-now" data-autobk-now>Fai una copia ora</button></div>`,async(wrap,close)=>{
    const box=wrap.querySelector(".autobk-list");
    const paint=async()=>{
      let rows=[]; try{ rows=await AutoBackup.list(); }catch(e){}
      const seen=new Set(); rows=rows.filter(r=>{ if(seen.has(r.at)) return false; seen.add(r.at); return true; });
      if(!rows.length){ box.innerHTML=`<p class="suite-modal-text">Nessuna copia ancora.</p>`; return; }
      box.innerHTML=rows.map(r=>`<div class="autobk-row"><span><b>${escapeHtml(fmtStamp(r.at))}</b><small>${escapeHtml(r.summary||"")}${r.reason&&r.reason!=="giornaliera"?` · ${escapeHtml(r.reason)}`:""}</small></span><button type="button" class="pill-btn" data-autobk="${escapeHtml(r.key)}">Ripristina</button></div>`).join("");
      box.querySelectorAll("[data-autobk]").forEach(b=>b.addEventListener("click",async()=>{
        const synced=!!(window.SuiteSync&&SuiteSync.signedIn);
        if(!await askConfirm(`Tornare ai dati di questa copia?${synced?" Con la sincronizzazione attiva vale anche per l'altro telefono.":""} Prima salvo i dati di adesso (puoi annullare da “Annulla ultima importazione”).`,{ok:"Ripristina"})) return;
        try{ const data=await AutoBackup.read(b.dataset.autobk); await AutoBackup.save("prima del ripristino").catch(()=>{}); close(); applyImported(data,"Copia automatica ripristinata"); }
        catch(e){ showToast("Ripristino non riuscito: "+(e.message||e)); }
      }));
    };
    wrap.querySelector("[data-autobk-now]").addEventListener("click",async()=>{ try{ await AutoBackup.save("a mano"); showToast("Copia salvata"); paint(); }catch(e){ showToast("Copia non riuscita"); } });
    paint();
  });
}
document.getElementById("autoBackupBtn")?.addEventListener("click",openAutoBackups);

/* v1.50.0 — F3: chiede a iOS di non cancellare i dati dell'app quando manca spazio, e mostra lo spazio usato. */
async function storageInfo(){
  const line=document.getElementById("storageLine"); if(!line||!navigator.storage) return;
  try{
    let persisted=navigator.storage.persisted?await navigator.storage.persisted():false;
    if(!persisted&&navigator.storage.persist&&state.couple.onboarded) persisted=await navigator.storage.persist();
    let used="";
    if(navigator.storage.estimate){ const e=await navigator.storage.estimate(); if(e&&e.usage!=null) used=`Spazio usato: ${(e.usage/1048576).toFixed(1).replace(".",",")} MB`; }
    line.textContent=[used,persisted?"dati protetti dalla pulizia automatica":"il telefono può liberare questo spazio se ne manca"].filter(Boolean).join(" · ");
    line.hidden=false;
  }catch(e){}
}
setTimeout(storageInfo,2500);

/* v1.50.0 — F4: diario delle modifiche arrivate dall'altro telefono (ultime 50, solo su questo telefono).
   Prima l'avviso diceva solo cosa era stato aggiunto; ora si vedono anche modifiche, spunte ed eliminazioni. */
const CHANGES_KEY="noidue_changes_log";
function changesLog(){ try{ const v=JSON.parse(localStorage.getItem(CHANGES_KEY)||"[]"); return Array.isArray(v)?v:[]; }catch(e){ return []; } }
function logPartnerChanges(before,after){
  if(!before||!after) return;
  const me=myPerson(), who=me?personName(me==="a"?"b":"a"):"L'altro telefono", at=new Date().toISOString(), out=[];
  const txName=t=>`“${t.name||categoriesById()[t.categoryId]?.name||"movimento"}” (${fmt(t.amount)})`;
  const bt=new Map((before.transactions||[]).map(t=>[t.id,t])), at2=new Map((after.transactions||[]).map(t=>[t.id,t]));
  at2.forEach((t,id)=>{ const p=bt.get(id); if(!p) out.push(`ha aggiunto ${txName(t)}`); else if(stableStr(p)!==stableStr(t)) out.push(`ha modificato ${txName(t)}`); });
  bt.forEach((t,id)=>{ if(!at2.has(id)) out.push(`ha eliminato ${txName(t)}`); });
  const bl=new Map((before.lists||[]).map(l=>[l.id,l]));
  (after.lists||[]).forEach(l=>{
    const pl=bl.get(l.id); if(!pl){ out.push(`ha creato la lista “${l.name}”`); return; }
    const bi=new Map((pl.items||[]).map(i=>[i.id,i])), ai=new Set((l.items||[]).map(i=>i.id));
    (l.items||[]).forEach(i=>{ const p=bi.get(i.id);
      if(!p) out.push(`ha aggiunto “${i.text}” a ${l.name}`);
      else if(!p.done&&i.done) out.push(`ha spuntato “${i.text}” in ${l.name}`);
      else if(p.done&&!i.done) out.push(`ha tolto la spunta a “${i.text}” in ${l.name}`);
      else if(stableStr(p)!==stableStr(i)) out.push(`ha modificato “${i.text}” in ${l.name}`); });
    (pl.items||[]).forEach(i=>{ if(!ai.has(i.id)) out.push(`ha tolto “${i.text}” da ${l.name}`); });
  });
  (before.lists||[]).forEach(l=>{ if(!(after.lists||[]).some(x=>x.id===l.id)) out.push(`ha eliminato la lista “${l.name}”`); });
  if(!out.length) return;
  const entries=out.length>30?[{at,who,text:`${out.length} modifiche ricevute insieme (es. ${out.slice(0,3).join("; ")}…)`}]:out.map(text=>({at,who,text}));
  safeSetLocalStorage(CHANGES_KEY,JSON.stringify([...entries.reverse(),...changesLog()].slice(0,50)),{notify:false});
}

/* v1.50.0 — F1: pallino della sincronizzazione sempre visibile (accanto all'occhio). Verde: a posto. Ambra: modifiche in
   attesa da più di 10 minuti (o offline). Rosso: ultima sincronizzazione non riuscita. Dopo 24 ore di errori, un avviso. */
function syncLevel(){
  const S=window.SuiteSync&&SuiteSync.state?SuiteSync.state("noidue"):null;
  if(!S||!S.signedIn) return {level:"off",S};
  const waitMin=S.dirty&&S.dirtySince?(Date.now()-Date.parse(S.dirtySince))/60000:0;
  if(S.status==="error") return {level:"err",S};
  if(S.status==="offline"&&S.dirty) return {level:"wait",S};
  if(waitMin>10) return {level:"wait",S};
  return {level:S.status==="syncing"?"busy":"ok",S};
}
function renderSyncDot(){
  const b=document.getElementById("syncDot"); if(!b) return;
  const {level,S}=syncLevel();
  b.hidden=level==="off";
  b.classList.toggle("err",level==="err"); b.classList.toggle("wait",level==="wait"); b.classList.toggle("busy",level==="busy");
  b.setAttribute("aria-label",level==="err"?"Sincronizzazione non riuscita: tocca per i dettagli":level==="wait"?"Modifiche in attesa di essere inviate":"Sincronizzazione a posto");
  // dopo 24 ore senza una sincronizzazione riuscita, un avviso (al massimo uno al giorno)
  if(level==="err"&&S){ const last=Date.parse(S.lastOk||S.lastSync||""); const k="noidue_sync_warned";
    if((!last||Date.now()-last>86400000)&&localStorage.getItem(k)!==todayISO()){ safeSetLocalStorage(k,todayISO(),{notify:false}); showToast("La sincronizzazione non riesce da più di un giorno: tocca il pallino rosso in alto",{error:true}); } }
}
function openSyncInfo(){
  if(!window.SuiteSync) return;
  const {level,S}=syncLevel(); const log=changesLog();
  const when=iso=>iso?fmtStamp(iso):"mai";
  const head=level==="err"?`<p class="sync-info-banner">Non riuscita: ${escapeHtml(S.error||"errore sconosciuto")}</p>`:"";
  const status=level==="wait"?`Modifiche in attesa da ${S.dirtySince?when(S.dirtySince):"poco"}.`:level==="err"?`Ultima riuscita: ${when(S.lastOk||S.lastSync)}.`:`A posto. Ultima sincronizzazione: ${when(S&&S.lastSync)}.`;
  SuiteSync.modal(`<h3>Sincronizzazione</h3>${head}<p class="suite-modal-text">${escapeHtml(status)}</p>
    <p class="suite-modal-text"><b>Cosa è cambiato dall'altro telefono</b></p>
    ${log.length?`<ul class="sync-info-list">${log.map(e=>`<li><span>${escapeHtml(e.who)} ${escapeHtml(e.text)}</span><small>${escapeHtml(fmtStamp(e.at))}</small></li>`).join("")}</ul>`:`<p class="suite-modal-text">Ancora niente da mostrare.</p>`}
    <div class="app-update-actions"><button type="button" data-sync-more>Impostazioni</button><button type="button" class="app-update-now" data-sync-now>↻ Sincronizza ora</button></div>`,(wrap,close)=>{
    wrap.querySelector("[data-sync-now]").addEventListener("click",()=>{ close(); if(syncNoiDue) syncNoiDue.sync("button"); });
    wrap.querySelector("[data-sync-more]").addEventListener("click",()=>{ close(); switchView("more"); const f=document.getElementById("moreSyncFold"); if(f){ f.open=true; setTimeout(()=>f.scrollIntoView({block:"start",behavior:"smooth"}),120); } });
  });
}
document.getElementById("syncDot")?.addEventListener("click",openSyncInfo);
setInterval(renderSyncDot,60000);
setTimeout(renderSyncDot,1500);

/* ---------------- v1.13.0 — Notifiche push
 "Il tuo partner ha aggiunto/rimosso qualcosa" ----------------
   Il telefono si iscrive (permesso + indirizzo push salvato in Supabase, tabella push_subscriptions,
   con couple_id e la persona "a"/"b" di questo telefono). Ogni volta che un telefono salva, la funzione
   notify-noidue su Supabase confronta i dati prima/dopo e avvisa SOLO i telefoni dell'altra persona.
   Guida completa: GUIDA_NOTIFICHE.txt */
const PUSH_VAPID_PUBLIC="BKczfpgprh7HLU-bzY9QFsHNGZTjh624LyPo3CvI97dn0F_TjlQjKR3tJbzQuEtBLkapU54HFEOpozXVfNIePNk";
const PUSH_FN="/functions/v1/notify-noidue";
let pushState={sub:null,row:null,busy:false,msg:"",err:false,loaded:false};
function pushSupported(){ return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window; }
function pushIsIOS(){ return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform==="MacIntel" && navigator.maxTouchPoints>1); }
function pushStandalone(){ return window.navigator.standalone===true || (window.matchMedia && matchMedia("(display-mode: standalone)").matches); }
function b64uToUint8(str){
  const pad="=".repeat((4-str.length%4)%4), b=atob((str+pad).replace(/-/g,"+").replace(/_/g,"/"));
  return Uint8Array.from(b,c=>c.charCodeAt(0));
}
function pushErrText(e){
  const t=String(e&&e.message||e||"");
  if(/monthly_summary|last_monthly_sent/.test(t)) return "Su Supabase manca il riepilogo mensile: esegui supabase/riepilogo_mensile.sql (vedi GUIDA_NOTIFICHE).";
  if(/push_subscriptions/.test(t) && /(does not exist|42P01|PGRST205|schema cache)/.test(t)) return "Su Supabase manca la colonna/tabella delle notifiche: esegui il passo 2 della guida.";
  if(/notify-noidue|404/.test(t) && /function|not found|NOT_FOUND/i.test(t)) return "Su Supabase manca la funzione notify-noidue: esegui il passo 4 della guida.";
  if(e&&e.auth) return "Rifai l'accesso alla sincronizzazione qui sopra.";
  return t.replace(/^Errore \d+:\s*/,"").slice(0,160) || "Qualcosa non ha funzionato.";
}
async function pushRegistration(){
  if(!("serviceWorker" in navigator)) return null;
  return (await navigator.serviceWorker.getRegistration()) || null;
}
async function refreshPushState(){
  if(!pushSupported()){ pushState.loaded=true; renderPushCard(); return; }
  try{
    const reg=await pushRegistration();
    pushState.sub=reg?await reg.pushManager.getSubscription():null;
    pushState.row=null;
    if(pushState.sub && window.SuiteSync && SuiteSync.signedIn){
      // select=* : se le colonne del riepilogo mensile non esistono ancora, semplicemente non arrivano
      const rows=await SuiteSync.api(`/rest/v1/push_subscriptions?select=*&app=eq.noidue&endpoint=eq.${encodeURIComponent(pushState.sub.endpoint)}`);
      pushState.row=rows[0]||null;
    }
  }catch(e){ pushState.msg=pushErrText(e); pushState.err=true; }
  pushState.loaded=true;
  renderPushCard();
}
function renderPushCard(){
  const card=document.getElementById("pushCard"); if(!card) return;
  const on=!!(pushState.sub && pushState.row && pushState.row.enabled!==false);
  let dot="off", status, inner="";
  if(!pushSupported()){
    status=pushIsIOS() && !pushStandalone()
      ? "Per ricevere le notifiche apri Noi Due dall'icona sulla schermata Home (iPhone con iOS 16.4 o successivo)."
      : "Questo browser non supporta le notifiche push.";
  } else if(!(window.SuiteSync && SuiteSync.signedIn)){
    status="Collega prima la sincronizzazione qui sopra: le notifiche partono dal server.";
  } else if(!myPerson()){
    status="Tocca prima \"Chi usa questo telefono\" qui sotto: serve per sapere a chi mandare gli avvisi.";
  } else if(!pushState.loaded){
    status="Controllo…"; dot="busy";
  } else if(on){
    dot="on";
    status="Attive su questo telefono.";
    const hasMonthly="monthly_summary" in pushState.row;
    inner=`<div class="push-settings">${hasMonthly
        ? `<label class="toggle-line push-line"><input type="checkbox" id="pushMonthlyInput"${pushState.row.monthly_summary!==false?" checked":""}> Riepilogo mensile (il giorno 1 alle 9:00)</label>
           <label class="toggle-line push-line"><input type="checkbox" id="pushAmountsInput"${pushState.row.show_amounts?" checked":""}> Mostra gli importi nel riepilogo e negli avvisi</label>`
        +("last_todo_sent" in pushState.row?`<label class="toggle-line push-line"><input type="checkbox" id="pushTodoInput"${pushState.row.todo_remind!==false?" checked":""}> Promemoria delle cose da fare (dalle 9, quelle in scadenza)</label>`
          :`<p class="push-msg">Promemoria: da attivare su Supabase.</p>`)
        /* v1.51.0 — F6 (budget superato) e F7 (spese fisse di domani): compaiono solo se su Supabase c'è notifiche_1.51.sql */
        +("last_fixed_sent" in pushState.row?`<label class="toggle-line push-line"><input type="checkbox" id="pushFixedInput"${pushState.row.fixed_remind!==false?" checked":""}> Preavviso delle spese fisse (la sera prima, dalle 18)</label>`:"")
        +("budget_alert" in pushState.row?`<label class="toggle-line push-line"><input type="checkbox" id="pushBudgetInput"${pushState.row.budget_alert!==false?" checked":""}> Avviso quando una categoria passa l'85% o il 100% del budget</label>`:"")
        +(!("last_fixed_sent" in pushState.row)||!("budget_alert" in pushState.row)?`<p class="push-msg">Spese fisse e budget: da attivare su Supabase.</p>`:"")
        : `<p class="push-msg">Riepilogo mensile: da attivare su Supabase.</p>`}</div>
      <div class="suite-sync-actions"><button type="button" class="suite-sync-primary primary" id="pushTestBtn"${pushState.busy?" disabled":""}>Invia una prova</button>${hasMonthly?`<button type="button" id="pushTestMonthlyBtn"${pushState.busy?" disabled":""}>Prova riepilogo</button>`:""}<button type="button" id="pushOffBtn"${pushState.busy?" disabled":""}>Disattiva</button></div>`;
  } else {
    status=Notification.permission==="denied"
      ? "Notifiche bloccate per Noi Due: riattivale in Impostazioni › Notifiche › Noi Due, poi torna qui."
      : "Ricevi un avviso quando il tuo partner aggiunge o rimuove un movimento o un articolo da una lista.";
    inner=`<button type="button" class="suite-sync-primary primary push-on-btn" id="pushOnBtn"${pushState.busy||Notification.permission==="denied"?" disabled":""}>🔔 Attiva notifiche</button>`;
  }
  const msg=pushState.msg?`<p class="push-msg${pushState.err?" err":""}">${escapeHtml(pushState.msg)}</p>`:"";
  card.innerHTML=`<h2>Notifiche</h2><p class="suite-sync-status"><span class="suite-sync-dot ${dot}" aria-hidden="true"></span>${escapeHtml(status)}</p>${inner}${msg}`;
}
let pushLastSigned=null;
function pushOnSyncStatus(){
  const signed=!!(window.SuiteSync && SuiteSync.signedIn);
  if(signed!==pushLastSigned){ pushLastSigned=signed; refreshPushState(); } else renderPushCard();
}
function pushSay(text,err=false){ pushState.msg=text; pushState.err=err; renderPushCard(); }
async function pushSaveRow(){
  if(syncNoiDue) await syncNoiDue.rowRef(); // assicura che coupleId sia risolto
  const j=pushState.sub.toJSON();
  await SuiteSync.api("/rest/v1/push_subscriptions?on_conflict=endpoint",{method:"POST",
    headers:{Prefer:"resolution=merge-duplicates,return=minimal"},
    json:{user_id:SuiteSync.userId,app:"noidue",couple_id:syncNoiDue?syncNoiDue.coupleId:null,person:myPerson()||null,
      endpoint:j.endpoint,p256dh:j.keys.p256dh,auth:j.keys.auth,
      tz:(Intl.DateTimeFormat().resolvedOptions().timeZone||"Europe/Rome"),device:navigator.userAgent.slice(0,120),
      enabled:true,updated_at:new Date().toISOString()}});
}
async function pushEnable(){
  if(pushState.busy) return;
  pushState.busy=true; pushSay("");
  try{
    // Il permesso va chiesto subito dopo il tocco (regola di iOS).
    const perm=await Notification.requestPermission();
    if(perm!=="granted"){ pushState.busy=false; pushSay(perm==="denied"?"Permesso negato. Puoi riattivarlo in Impostazioni › Notifiche › Noi Due.":"Permesso non concesso.",true); return; }
    const reg=await pushRegistration();
    if(!reg) throw new Error("Service worker non attivo: riapri l'app e riprova.");
    pushState.sub=(await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64uToUint8(PUSH_VAPID_PUBLIC)}));
    await pushSaveRow();
    pushState.row={enabled:true};
    setTimeout(refreshPushState,300);
    pushState.busy=false; pushSay("Fatto. Tocca \"Invia una prova\" per controllare che arrivino.");
  }catch(e){ pushState.busy=false; pushSay(pushErrText(e),true); }
}
async function pushDisable(){
  if(pushState.busy||!pushState.sub) return;
  pushState.busy=true; renderPushCard();
  const endpoint=pushState.sub.endpoint;
  try{ await SuiteSync.api(`/rest/v1/push_subscriptions?endpoint=eq.${encodeURIComponent(endpoint)}`,{method:"DELETE"}); }catch(e){}
  try{ await pushState.sub.unsubscribe(); }catch(e){}
  pushState.sub=null; pushState.row=null; pushState.busy=false;
  pushSay("Notifiche disattivate su questo telefono.");
}
async function pushTest(kind){
  if(pushState.busy) return;
  const monthly=kind==="monthly";
  pushState.busy=true; pushSay(monthly?"Invio il riepilogo del mese scorso…":"Invio la prova…");
  try{
    if(monthly && syncNoiDue && syncNoiDue.sync) { try{ await syncNoiDue.sync("push-test"); }catch(e){} } // la funzione legge i dati online
    const r=await SuiteSync.api(PUSH_FN,{method:"POST",json:monthly?{test:"monthly",endpoint:pushState.sub.endpoint}:{test:true}});
    pushState.busy=false;
    pushSay(r&&r.sent?(monthly?"Riepilogo inviato a questo telefono: dovrebbe arrivare tra pochi secondi.":"Prova inviata: dovrebbe arrivare tra pochi secondi su tutti i telefoni della coppia."):"La prova non è partita: disattiva e riattiva le notifiche.",!(r&&r.sent));
  }catch(e){ pushState.busy=false; pushSay(pushErrText(e),true); }
}
async function pushUpdate(patch){
  if(!pushState.sub||!pushState.row) return;
  const prev=Object.assign({},pushState.row);
  Object.assign(pushState.row,patch); pushState.msg=""; renderPushCard();
  try{
    await SuiteSync.api(`/rest/v1/push_subscriptions?endpoint=eq.${encodeURIComponent(pushState.sub.endpoint)}`,{method:"PATCH",
      headers:{Prefer:"return=minimal"},json:Object.assign({updated_at:new Date().toISOString()},patch)});
  }catch(e){ pushState.row=prev; pushSay(pushErrText(e),true); }
}
document.getElementById("pushCard")?.addEventListener("click",e=>{
  const id=e.target.closest("button")?.id;
  if(id==="pushOnBtn") pushEnable();
  else if(id==="pushOffBtn") pushDisable();
  else if(id==="pushTestBtn") pushTest();
  else if(id==="pushTestMonthlyBtn") pushTest("monthly");
});
document.getElementById("pushCard")?.addEventListener("change",e=>{
  if(e.target.id==="pushMonthlyInput") pushUpdate({monthly_summary:e.target.checked});
  else if(e.target.id==="pushTodoInput") pushUpdate({todo_remind:e.target.checked}); // v1.50.0 — mancava "else"
  else if(e.target.id==="pushFixedInput") pushUpdate({fixed_remind:e.target.checked}); // v1.51.0 — F7
  else if(e.target.id==="pushBudgetInput") pushUpdate({budget_alert:e.target.checked}); // v1.51.0 — F6
  else if(e.target.id==="pushAmountsInput") pushUpdate({show_amounts:e.target.checked});
});
setTimeout(refreshPushState,1500);

/* v1.12.0 — Avviso quando l'altra persona aggiunge qualcosa (dopo la sincronizzazione). */
function notifyPartnerChanges(beforeItems,beforeTx){
  const me=myPerson(); if(!me) return;
  const other=me==="a"?"b":"a", parts=[];
  const via=[];
  state.lists.forEach(l=>{
    const fresh=(l.items||[]).filter(i=>!beforeItems.has(i.id));
    const n=fresh.filter(i=>i.addedBy===other).length, v=fresh.filter(i=>i.via).length;
    if(n) parts.push(`${n} ${n===1?"cosa":"cose"} a ${l.name}`);
    if(v) via.push(`${v} ${v===1?"prodotto":"prodotti"} a ${l.name}`);
  });
  const tx=state.transactions.filter(t=>!beforeTx.has(t.id)).length;
  if(tx) parts.push(`${tx} ${tx===1?"movimento":"movimenti"}`);
  /* 1.56.0 — niente più avviso a comparsa (usciva a ogni apertura dell'app): le modifiche restano nel diario della sincronizzazione */
  return;
}
setTimeout(()=>{ if(window.SuiteSync&&SuiteSync.signedIn&&!myPerson()&&state.couple.onboarded) askWhoAmI(); },3500);
document.addEventListener("submit",e=>{ if(e.target.closest&&e.target.closest("[data-suite-sync-login]")) setTimeout(()=>{ if(SuiteSync.signedIn&&!myPerson()) askWhoAmI(); },2500); });
document.getElementById("noidueMeBtn")?.addEventListener("click",askWhoAmI);
/* ===== BOLLE "ANALISI" (comuni alle app) =====
   Cerchi con l'area proporzionale al valore, impaccati attorno al centro (stile app della banca): il più grande al
   centro, gli altri appoggiati vicino. Un valore a zero resta una bolla piccola e spenta. Senza librerie. */
function bubPack(items, W, H) {
  var vals = items.map(function (it) { return Math.max(0, Number(it.value) || 0); });
  var max = Math.max.apply(null, vals.concat([0]));
  var R = Math.min(W, H) * 0.34, Rmin = R * 0.36, gap = Math.min(W, H) * 0.025;
  var C = items.map(function (it, i) { return { i: i, r: vals[i] > 0 && max > 0 ? Math.max(Rmin, R * Math.sqrt(vals[i] / max)) : Rmin * 0.92 }; });
  var order = C.slice().sort(function (a, b) { return b.r - a.r; }), placed = [];
  order.forEach(function (c, n) {
    if (!n) { c.x = 0; c.y = 0; placed.push(c); return; }
    var best = null, A = 0, gx = 0, gy = 0;
    placed.forEach(function (q) { var w = q.r * q.r; A += w; gx += q.x * w; gy += q.y * w; });
    gx /= A; gy /= A;
    placed.forEach(function (p) {
      for (var k = 0; k < 72; k++) {
        var a = (k / 72) * Math.PI * 2, d = p.r + c.r + gap, x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
        var ok = placed.every(function (q) { return Math.hypot(q.x - x, q.y - y) >= q.r + c.r + gap - 0.01; });
        if (!ok) continue;
        /* vicino al baricentro (gruppo compatto); la seconda va in alto a destra come nella banca */
        var score = Math.hypot((x - gx) * (H / W), (y - gy)) + (n === 1 ? Math.abs(Math.atan2(y, x) + 0.55) * 4 : 0);
        if (!best || score < best.s) best = { x: x, y: y, s: score };
      }
    });
    c.x = best ? best.x : 0; c.y = best ? best.y : 0; placed.push(c);
  });
  var x0 = Math.min.apply(null, C.map(function (c) { return c.x - c.r; })), x1 = Math.max.apply(null, C.map(function (c) { return c.x + c.r; }));
  var y0 = Math.min.apply(null, C.map(function (c) { return c.y - c.r; })), y1 = Math.max.apply(null, C.map(function (c) { return c.y + c.r; }));
  var pad = Math.min(W, H) * 0.04, s = Math.min((W - 2 * pad) / (x1 - x0), (H - 2 * pad) / (y1 - y0), 1.25);
  var cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  return C.map(function (c) { return { x: W / 2 + (c.x - cx) * s, y: H / 2 + (c.y - cy) * s, r: c.r * s }; });
}
/* items: [{key, label, value, text (cifra già scritta), color, ink?}] → bolle; attr(it) = attributo per il tocco */
function bubChartHtml(items, o) {
  o = o || {};
  var W = 340, H = o.h || 260, P = bubPack(items, W, H), esc = o.esc || function (s) { return String(s); };
  return '<div class="bub-wrap" style="aspect-ratio:' + W + '/' + H + '">' + items.map(function (it, i) {
    var p = P[i], zero = !(Number(it.value) > 0), d = p.r * 2, fs = Math.max(11, Math.min(26, p.r * 0.3)), ls = Math.max(9, Math.min(14, p.r * 0.15));
    var small = p.r < 22, tiny = p.r < 34;
    return '<button type="button" class="bub' + (zero ? ' zero' : '') + (it.on ? ' on' : '') + '" ' + (o.attr ? o.attr(it) : '') +
      ' aria-label="' + esc(it.label + ' ' + it.text) + '" style="left:' + ((p.x - p.r) / W * 100).toFixed(2) + '%;top:' + ((p.y - p.r) / H * 100).toFixed(2) + '%;width:' + (d / W * 100).toFixed(2) + '%;--bc:' + (zero ? 'var(--bub-zero)' : it.color) + ';--bi:' + (it.ink || (zero ? 'var(--bub-zero-ink)' : '#0b0d0c')) + ';animation-delay:' + (i * 60) + 'ms" aria-label="' + esc(it.label + ': ' + it.text) + '">' +
      '<b style="font-size:' + fs.toFixed(1) + 'px">' + esc(it.text) + '</b>' + (small ? '' : '<small style="font-size:' + (tiny ? 8.5 : ls).toFixed(1) + 'px">' + esc(tiny ? String(it.label).slice(0, 8) : it.label) + '</small>') + '</button>';
  }).join('') + '</div>';
}
/* legenda come nella banca: pallino, nome, cifra sotto */
function bubLegendHtml(items, o) {
  o = o || {};
  var esc = o.esc || function (s) { return String(s); };
  return '<div class="bub-leg">' + (o.title ? '<p class="bub-leg-t">' + esc(o.title) + '</p>' : '') + items.map(function (it) {
    var zero = !(Number(it.value) > 0);
    return '<' + (o.attr ? 'button type="button" ' + o.attr(it) : 'div') + ' class="bub-li' + (o.attr ? ' tap' : '') + '"><i style="--bc:' + (zero ? 'var(--bub-zero)' : it.color) + '"></i><span><b>' + esc(it.label) + '</b><small>' + esc(it.sub || it.text) + '</small></span>' + (it.side ? '<em>' + esc(it.side) + '</em>' : '') + (o.attr ? '<u aria-hidden="true">›</u>' : '') + '</' + (o.attr ? 'button' : 'div') + '>';
  }).join('') + '</div>';
}
/* mesi in alto (set · ott · nov): months = [{key, label}] */
function bubMonthsHtml(months, sel, attrName) {
  return '<div class="bub-months" role="tablist">' + months.map(function (m) {
    return '<button type="button" role="tab" aria-selected="' + (m.key === sel) + '" class="' + (m.key === sel ? 'on' : '') + '" ' + attrName + '="' + m.key + '">' + m.label + '</button>';
  }).join('') + '</div>';
}
function bubLastMonths(n, endIso) {
  var MS = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'], d = endIso ? new Date(endIso + '-01T12:00:00') : new Date(), out = [];
  for (var i = n - 1; i >= 0; i--) { var x = new Date(d.getFullYear(), d.getMonth() - i, 1); out.push({ key: x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0'), label: MS[x.getMonth()], long: x.toLocaleDateString('it-IT', { month: 'long', year: 'numeric' }) }); }
  return out;
}

/* =========================================================
   v1.46.0 — ANALISI A BOLLE (stile app della banca)
   Saldi: "Chi paga" del mese (Persona 1, Persona 2, Cassa comune). Statistiche: dove vanno i soldi del mese, per
   categoria o per gruppo. Mesi in alto, elenco sotto, un tocco apre i movimenti.
   ========================================================= */
function ndMoney(v){ return balancesHidden?"••••":new Intl.NumberFormat("it-IT",{maximumFractionDigits:0}).format(Math.round(v))+" €"; }
function ndMovementsSheet(title,sub,list){
  const total=list.reduce((s,t)=>s+t.amount,0);
  openSheet("tpl-day-detail",(node)=>{
    node.classList.add("stats-cat-sheet");
    node.querySelector("#dayDetailTitle").textContent=title;
    const p=document.createElement("p");p.className="stats-cat-sub";
    p.innerHTML=`<span>${escapeHtml(sub)} · ${list.length} moviment${list.length===1?"o":"i"}</span><b>${maskAmt(fmt(total))}</b>`;
    node.querySelector(".sheet-head").after(p);
    renderTxRows(node.querySelector("#dayDetailList"),list.slice().sort((a,b)=>b.date.localeCompare(a.date)));
    const empty=node.querySelector("#dayDetailEmptyHint"); empty.textContent="Nessun movimento nel mese."; empty.hidden=list.length>0;
  });
}
function ndExpensesOf(ym){ return state.transactions.filter(t=>t.type==="expense"&&!t.isBalanceAdjustment&&String(t.date).startsWith(ym)); }
/* Saldi › Chi paga */
function ndPayData(ym){
  const tx=ndExpensesOf(ym), by={a:[],b:[],joint:[]};
  tx.forEach(t=>{ const o=accOwner(t.accountId); by[o==="a"||o==="b"?o:"joint"].push(t); });
  const y=Number(ym.slice(0,4)), m=Number(ym.slice(5,7))-1, st=coupleMonthStats(y,m);
  return ["a","b","joint"].map(k=>{ const v=by[k].reduce((s,t)=>s+t.amount,0);
    return {key:k,label:k==="joint"?"Cassa comune":personName(k),value:v,text:ndMoney(v),sub:fmt(v)+(k!=="joint"?` pagati · quota ${maskAmt(fmt(st.quota[k]))}`:" dalla cassa comune"),color:personColor(k),ink:"#fff",list:by[k]}; }).filter(i=>i.key!=="joint"||i.value>0.004); /* 1.54.0 — NG3: la cassa comune a 0 € non si mostra */
}
function renderCoupleBubbles(){
  const view=document.getElementById("view-coppia"), grid=view?.querySelector('.forecast-grid[aria-label="Chi ha pagato in tutto"]'); if(!grid) return;
  let box=document.getElementById("coupleBubbles");
  if(!box){ box=document.createElement("div"); box.id="coupleBubbles"; box.className="section-block bub-card nd-bub"; (grid.closest(".nd-sempre")||grid).before(box); }
  const months=bubLastMonths(3); if(!ndBubM||!months.some(m=>m.key===ndBubM)) ndBubM=months[2].key;
  const items=ndPayData(ndBubM), mo=months.find(m=>m.key===ndBubM), tot=items.reduce((s,i)=>s+i.value,0);
  items.forEach(i=>{ i.side=tot>0?Math.round(i.value/tot*100)+"%":""; });
  const esc=escapeHtml;
  box.innerHTML=`<div class="bub-head"><div><h2>Chi paga</h2><p>Spese di ${esc(mo.long)}${tot>0?` · ${maskAmt(fmt(tot))} in tutto`:""}</p></div></div>`+bubMonthsHtml(months,ndBubM,"data-ndbm")+
    // v1.50.0 — legenda nello stesso ordine delle bolle (dalla più grande), prima era per persona
    (tot>0?bubChartHtml(items,{esc,h:230,attr:it=>`data-ndbk="${it.key}"`})+bubLegendHtml(items.slice().sort((x,y)=>y.value-x.value),{esc,attr:it=>`data-ndbk="${it.key}"`}):`<p class="bub-empty">Nessuna spesa a ${esc(mo.long)}.</p>`);

}
/* Statistiche › Dove vanno i soldi (categorie o gruppi) */
function ndSpendData(ym,mode){
  const tx=ndExpensesOf(ym), by=new Map(), cats=categoriesById(), grs=groupsById();
  tx.forEach(t=>{
    let k,lab,em,col;
    if(mode==="grp"){ const g=grs[groupOf(t)]; k=g?g.id:"none"; lab=g?g.name:"Senza gruppo"; em=g?.emoji||""; col=safeColor(g?.color,"#8a9590"); }
    else { const c=cats[t.categoryId]; k=c?c.id:"none"; lab=c?c.name:"Senza categoria"; em=c?.emoji||""; col=safeColor(c?.color,"#8a9590"); }
    const x=by.get(k)||{key:k,label:lab,emoji:em,color:col,value:0,list:[]}; x.value+=t.amount; x.list.push(t); by.set(k,x);
  });
  let out=[...by.values()].sort((a,b)=>b.value-a.value);
  /* v1.50.0 — Prima le prime 5 e tutto il resto in "Altro", che spesso diventava la bolla più grande e non spiegava niente.
     Ora almeno 7 voci; "Altro" raccoglie il resto solo se pesa meno del 15% (altrimenti si mostrano più voci, fino a 12). */
  { const all=out.reduce((s,g)=>s+g.value,0); let n=Math.min(7,out.length);
    const restOf=k=>out.slice(k).reduce((s,g)=>s+g.value,0);
    while(n<out.length&&n<12&&all>0&&restOf(n)/all>=0.15) n++;
    if(out.length>n+1){ const rest=out.slice(n); out=out.slice(0,n).concat([{key:"rest",label:"Altro",emoji:"",color:"#8a9590",value:rest.reduce((s,g)=>s+g.value,0),list:[].concat(...rest.map(g=>g.list))}]); } }

  const tot=out.reduce((s,g)=>s+g.value,0);
  const avg=ndSpendAverages(ym,mode); // v1.51.0 — F9: confronto con la media dei 3 mesi prima
  out.forEach(g=>{ g.text=ndMoney(g.value); g.sub=fmt(g.value)+` · ${g.list.length} moviment${g.list.length===1?"o":"i"}`+ndAvgNote(g.value,avg.get(g.key),avg.partial); g.side=tot>0?Math.round(g.value/tot*100)+"%":""; g.ink="#fff"; });
  return out;
}
/* v1.51.0 — F9: media per categoria (o gruppo) dei 3 mesi prima di "ym", contando solo i mesi in cui avete speso qualcosa.
   Per il mese in corso la media è riportata allo stesso giorno (es. il 10 si confronta con un terzo di mese), così
   "+40%" non dipende dal fatto che il mese non è finito. */
function ndSpendAverages(ym,mode){
  const out=new Map(), cats=categoriesById(), grs=groupsById();
  const [y,m]=ym.split("-").map(Number), now=new Date(), current=y===now.getFullYear()&&m===now.getMonth()+1;
  const frac=current?Math.min(1,now.getDate()/new Date(y,m,0).getDate()):1;
  let used=0;
  for(let i=1;i<=3;i++){
    const d=new Date(y,m-1-i,1), k=`${d.getFullYear()}-${pad2(d.getMonth()+1)}`, tx=ndExpensesOf(k); if(!tx.length) continue; used++;
    tx.forEach(t=>{ let key; if(mode==="grp"){ const g=grs[groupOf(t)]; key=g?g.id:"none"; } else { const c=cats[t.categoryId]; key=c?c.id:"none"; } out.set(key,(out.get(key)||0)+t.amount); });
  }
  if(used) out.forEach((v,k)=>out.set(k,v/used*frac)); else out.clear();
  out.partial=current; return out;
}
function ndAvgNote(value,avg,partial){
  if(!(avg>=1)) return "";
  const pct=Math.round((value-avg)/avg*100);
  if(Math.abs(pct)<10) return " · come la media";
  return ` · ${pct>0?"▲ +":"▼ −"}${Math.abs(pct)}% sulla media${partial?" (a oggi)":""}`;
}
/* v1.51.0 — F9: Statistiche › Persone. Chi ha pagato nel mese scelto e negli ultimi 3 mesi, e quanto toccava a ciascuno. */
function ndPeopleHtml(months,esc){
  const rows=months.map(mo=>{ const d=ndPayData(mo.key); return {mo,d,tot:d.reduce((s,i)=>s+i.value,0)}; });
  const sum={a:0,b:0,joint:0}; rows.forEach(r=>r.d.forEach(i=>{ sum[i.key]+=i.value; }));
  const all=sum.a+sum.b+sum.joint; if(!(all>0)) return "";
  let qa=0,qb=0; months.forEach(mo=>{ const st=coupleMonthStats(Number(mo.key.slice(0,4)),Number(mo.key.slice(5,7))-1); qa+=st.quota.a; qb+=st.quota.b; });
  const name=k=>k==="joint"?"Comune":personName(k), pct=v=>Math.round(v/all*100)+"%";
  const max=Math.max(...rows.map(r=>r.tot),1);
  const bar=r=>`<span class="per-bar" style="width:${Math.max(2,Math.round(r.tot/max*100))}%">${r.d.filter(i=>i.value>0).map(i=>`<i style="flex:${i.value.toFixed(2)};background:${safeColor(i.color,"#8a9590")}"></i>`).join("")}</span>`;
  return `<div class="per-box"><p class="bub-leg-t">Ultimi 3 mesi</p>`
    +`<p class="per-line">${["a","b","joint"].filter(k=>sum[k]>0).map(k=>`<span><i style="background:${safeColor(personColor(k),"#8a9590")}"></i>${esc(name(k))} <b>${pct(sum[k])}</b></span>`).join("")}</p>`
    +`<div class="per-rows">${rows.map(r=>`<div class="per-row"><span class="per-m">${esc(r.mo.label)}</span>${r.tot>0?bar(r):`<span class="per-bar per-empty"></span>`}<b>${esc(ndMoney(r.tot))}</b></div>`).join("")}</div>`
    +((qa+qb)>0.004?`<p class="per-quota">Quanto toccava a ciascuno (spese pagate da voi due): ${esc(personName("a"))} ${maskAmt(fmt(qa))} · ${esc(personName("b"))} ${maskAmt(fmt(qb))}</p>`:"")
    +`</div>`;
}
function renderStatsBubblesNd(){
  const view=document.getElementById("view-stats"); if(!view) return;
  let box=document.getElementById("statsBubbles");
  if(!box){ box=document.createElement("div"); box.id="statsBubbles"; box.className="stat-card wide-stat bub-card"; view.insertBefore(box,view.firstElementChild); }
  const months=bubLastMonths(3); if(!ndStM||!months.some(m=>m.key===ndStM)) ndStM=months[2].key;
  const per=ndStMode==="per"; // v1.51.0 — F9: terza scheda "Persone"
  const items=per?ndPayData(ndStM).map(i=>({...i,side:""})):ndSpendData(ndStM,ndStMode), mo=months.find(m=>m.key===ndStM), tot=items.reduce((s,i)=>s+i.value,0), esc=escapeHtml;
  if(per) items.forEach(i=>{ i.side=tot>0?Math.round(i.value/tot*100)+"%":""; });
  box.innerHTML=`<div class="bub-head"><div><h2>Analisi</h2><p>Dove vanno i soldi · ${esc(mo.long)}${tot>0?` · ${maskAmt(fmt(tot))}`:""}</p></div></div>`+
    `<div class="bub-row">${bubMonthsHtml(months,ndStM,"data-ndsm")}<div class="bub-seg" role="tablist"><button type="button" class="${ndStMode==="cat"?"on":""}" data-ndsmode="cat">Categorie</button><button type="button" class="${ndStMode==="grp"?"on":""}" data-ndsmode="grp">Gruppi</button><button type="button" class="${per?"on":""}" data-ndsmode="per">Persone</button></div></div>`+
    (tot>0?bubChartHtml(items,{esc,attr:it=>per?`data-ndpk="${esc(it.key)}"`:`data-ndsk="${esc(it.key)}"`})+bubLegendHtml(per?items.slice().sort((x,y)=>y.value-x.value):items,{esc,title:per?"Chi ha pagato":ndStMode==="grp"?"Gruppi":"Categorie",attr:it=>per?`data-ndpk="${esc(it.key)}"`:`data-ndsk="${esc(it.key)}"`}):`<p class="bub-empty">Nessuna spesa a ${esc(mo.long)}.</p>`)
    +(per?ndPeopleHtml(months,esc):"");
}
document.addEventListener("click",e=>{
  const t=e.target; if(!t.closest) return;
  const bm=t.closest("[data-ndbm]"), bk=t.closest("[data-ndbk]"), sm=t.closest("[data-ndsm]"), smo=t.closest("[data-ndsmode]"), sk=t.closest("[data-ndsk]");
  if(bm){ ndBubM=bm.dataset.ndbm; renderCoupleBubbles(); }
  else if(bk){ const it=ndPayData(ndBubM).find(x=>x.key===bk.dataset.ndbk), mo=bubLastMonths(3).find(m=>m.key===ndBubM); if(it) ndMovementsSheet(`Pagate da ${it.label}`,mo?mo.long:"",it.list); }
  else if(sm){ ndStM=sm.dataset.ndsm; renderStats(); }
  else if(smo){ ndStMode=smo.dataset.ndsmode; renderStatsBubblesNd(); }
  else if(t.closest("[data-ndpk]")){ const k=t.closest("[data-ndpk]").dataset.ndpk, it=ndPayData(ndStM).find(x=>x.key===k), mo=bubLastMonths(3).find(m=>m.key===ndStM); if(it) ndMovementsSheet(`Pagate da ${it.label}`,mo?mo.long:"",it.list); } // v1.51.0 — F9
  else if(sk){ const it=ndSpendData(ndStM,ndStMode).find(x=>x.key===sk.dataset.ndsk), mo=bubLastMonths(3).find(m=>m.key===ndStM); if(it) ndMovementsSheet(`${it.emoji?it.emoji+" ":""}${it.label}`,mo?mo.long:"",it.list); }
});

/* ===================== 1.54.0 — Spesa calcolata dal menu, Oggi in Home, curva delle spese, appunti da Bilancio ===================== */
/* Quantità di un ingrediente: grammi/ml ("100 g", "1 scatoletta (80 g)", "200 ml"), pezzi ("3", "½") o non misurabile ("1 cucchiaio"). */
function dtQty(s){
  s=String(s||"").trim(); let m=/\((\d+(?:[.,]\d+)?)\s*(kg|g|ml|l)\)/i.exec(s);
  if(m){ const c=/^(\d+)\s/.exec(s); let v=Number(m[1].replace(",",".")); if(/^(kg|l)$/i.test(m[2])) v*=1000; return {g:v*(c?Number(c[1]):1)}; }
  m=/^(\d+(?:[.,]\d+)?)\s*(kg|g|ml|l)\b/i.exec(s); if(m){ let v=Number(m[1].replace(",",".")); if(/^(kg|l)$/i.test(m[2])) v*=1000; return {g:v}; }
  m=/^(½|\d+(?:[.,]\d+)?)$/.exec(s); if(m) return {n:m[1]==="½"?0.5:Number(m[1].replace(",","."))};
  m=/^(½|\d+(?:[.,]\d+)?)\s*(bust[ae]|confezion[ei]|vasett[oi]|scatolett[ae])\b/i.exec(s); if(m) return {p:m[1]==="½"?0.5:Number(m[1].replace(",","."))};
  return {u:1};
}
function dtPack(name){ const all=[...String(name).matchAll(/(\d+(?:[.,]\d+)?)\s*(kg|g|ml|l)\b/gi)], m=all[all.length-1]; if(!m) return 0; let v=Number(m[1].replace(",",".")); if(/^(kg|l)$/i.test(m[2])) v*=1000; return v; }
const DIETA_FISSA=[["Mele 1,5 kg",1],["Banane 1 kg",1],["Arance o clementine 2 kg",1],["Kiwi 500 g",1],["Frutta secca 200 g",2]]; /* frutta e spuntini della settimana */
const DIETA_DISPENSA=/olio|spezie|aglio|caff|miele|marmellata|pangrattato|cipoll|pesto|olive|ricotta salata/i;
function dietaWeekNeeds(){
  const P=new Map();
  DIETA.settimana.forEach((day,d)=>day.forEach((def,i)=>{ const r=dietaRecipe(dietaChosen(d,i)); if(!r) return;
    r.ing.forEach(x=>{ const prod=x[3]; if(!prod) return; const e=P.get(prod)||{prod,g:0,n:0,u:0,uses:0}; e.uses++;
      [x[1],x[2]].forEach(s=>{ const q=dtQty(s); if(q.g) e.g+=q.g; else if(q.n) e.n+=q.n; else if(q.p) e.p=(e.p||0)+q.p; else e.u++; }); P.set(prod,e); }); }));
  const out=[...P.values()].map(e=>{ const pack=dtPack(e.prod); let qty=1, how="";
    if(e.g>0&&pack>0){ qty=Math.max(1,Math.ceil((e.g-1e-6)/pack)); how=`${fmtInt(e.g)} ${/ l\b|ml/i.test(e.prod)?"ml":"g"} in settimana`; }
    else if(e.n>0&&/uova/i.test(e.prod)){ qty=Math.max(1,Math.ceil(e.n)); how=`${fmtInt(Math.ceil(e.n))} uova in settimana`; }
    else if(e.p>0){ qty=Math.max(1,Math.ceil(e.p-1e-6)); how=`${String(Math.round(e.p*10)/10).replace(".",",")} confezioni in settimana`; }
    else how=`in ${e.uses} ${e.uses===1?"ricetta":"ricette"}`;
    const pantry=(e.g===0&&e.n===0&&!e.p)||DIETA_DISPENSA.test(e.prod);
    return {prod:e.prod,qty,how,pantry}; });
  DIETA_FISSA.forEach(([prod,q])=>{ if(!out.some(o=>o.prod===prod)) out.push({prod,qty:q,how:"frutta e spuntini",pantry:false}); });
  return out.sort((a,b)=>Number(a.pantry)-Number(b.pantry)||a.prod.localeCompare(b.prod,"it"));
}
/* mette in lista Spesa: se il prodotto c'è già (anche comprato o negli acquistati sempre) torna da comprare con la quantità giusta */
function dietaPutInShopping(rows){
  const l=shoppingListForDiet(); if(!l){ showToast("Crea prima una lista 🛒 Spesa in Liste"); return -1; }
  let n=0; rows.forEach(r=>{ const k=normName(parseQty(r.prod).text), it=l.items.find(i=>normName(parseQty(i.text).text)===k);
    if(it){ const wasCat=!it.always&&!it.next; if(it.done||wasCat||(it.qty||1)<r.qty){ it.done=false; it.qty=Math.max(it.qty||1,r.qty); toShopList(l,it); n++; } }
    else { const ni=toShopList(l,newListItem(r.prod)); ni.qty=r.qty; l.items.push(ni); n++; } });
  if(n){ persist(); renderCoupleLists(); if(listDetailRefresh) listDetailRefresh(); }
  return n;
}
function openDietaShop(){
  const rows=dietaWeekNeeds(), l=shoppingListForDiet(), have=new Map((l?l.items:[]).map(i=>[normName(parseQty(i.text).text),i]));
  openSheet("tpl-recipe",(node,close)=>{
    node.querySelector("#recipeTitle").textContent="🛒 Spesa della settimana";
    const st=rows.map(r=>{ const it=have.get(normName(parseQty(r.prod).text)), inList=!!(it&&!it.done&&!it.always); return {...r,inList,on:!r.pantry&&!inList}; });
    const paint=()=>{ const n=st.filter(r=>r.on).length;
      node.querySelector("#recipeBody").innerHTML=`<p class="dt-time-line">Per due, dal menu della settimana.</p>
        <div class="dt-shoplist">${st.map((r,i)=>`<label class="dt-shoprow${r.pantry?" pantry":""}"><input type="checkbox" data-i="${i}"${r.on?" checked":""}><span><b>${r.qty>1?r.qty+" × ":""}${escapeHtml(r.prod)}</b><small>${escapeHtml(r.how)}${r.inList?" · già in lista":r.pantry?" · di solito in dispensa":""}</small></span></label>`).join("")}</div>`;
      const b=node.querySelector("#recipeShopBtn"); b.hidden=false; b.disabled=!n; b.textContent=n?`🛒 Metti in lista ${n} ${n===1?"prodotto":"prodotti"}`:"Niente da mettere in lista";
      node.querySelectorAll("[data-i]").forEach(c=>c.addEventListener("change",()=>{ st[Number(c.dataset.i)].on=c.checked; paint(); })); };
    paint();
    node.querySelector("#recipeShopBtn").addEventListener("click",()=>{ const n=dietaPutInShopping(st.filter(r=>r.on)); if(n<0) return; showToast(n?`🛒 ${n} ${n===1?"prodotto":"prodotti"} in Spesa`:"Era già tutto in lista"); close(); });
  });
}
/* costo della spesa a settimana: acquisti della lista Spesa con il prezzo, ultime 4 settimane */
function dietaWeekCost(){ const l=shoppingListForDiet(); if(!l) return 0; const from=new Date(Date.now()-28*86400000).toISOString();
  const s=(l.purchases||[]).filter(p=>p.price>0&&String(p.at)>=from).reduce((a,p)=>a+p.price*(p.qty||1),0); return s>0?Math.round(s/4*100)/100:0; }
/* NG1 — Home › Oggi: pranzo e cena del menu, spese fisse dei prossimi 3 giorni, cose da fare in scadenza */
function renderHomeToday(){
  const box=document.getElementById("homeToday"); if(!box) return;
  const now=new Date(), d=(now.getDay()+6)%7, today=todayISO(), iso=n=>{ const x=new Date(now.getFullYear(),now.getMonth(),now.getDate()+n); return `${x.getFullYear()}-${pad2(x.getMonth()+1)}-${pad2(x.getDate())}`; };
  const rows=[], row=(ic,lab,txt,attr)=>`<${attr?"button type=\"button\"":"div"} class="td-row"${attr||""}><span class="td-ic" aria-hidden="true">${ic}</span><span class="td-t"><small>${escapeHtml(lab)}</small><b>${txt}</b></span>${attr?`<i aria-hidden="true">›</i>`:""}</${attr?"button":"div"}>`;
  if(state.dieta&&state.dieta.home===false){} else {
    const p=dietaRecipe(dietaChosen(d,1)), c=dietaRecipe(dietaChosen(d,2));
    if(p&&now.getHours()<15) rows.push(row("🍽️","Pranzo",`${p.emoji} ${escapeHtml(p.nome)}`,` data-td-rec="${p.id}" data-td-slot="${d}-1"`));
    if(c) rows.push(row("🌙","Cena",`${c.emoji} ${escapeHtml(c.nome)}`,` data-td-rec="${c.id}" data-td-slot="${d}-2"`));
  }
  const lim=iso(3), lab=x=>x===today?"oggi":x===iso(1)?"domani":`${Number(x.slice(8,10))}/${Number(x.slice(5,7))}`;
  (state.recurring||[]).filter(r=>r&&r.type!=="income"&&r.nextDate&&r.nextDate>=today&&r.nextDate<=lim&&(!r.endDate||r.nextDate<=r.endDate)).sort((a,b)=>a.nextDate.localeCompare(b.nextDate)).slice(0,2)
    .forEach(r=>rows.push(row("📅",`Spesa fissa · ${lab(r.nextDate)}`,`${escapeHtml(r.name||"Spesa fissa")} · ${balancesHidden?"••••":fmt(r.amount)}`,"")));
  const tm=iso(1), due=[]; (state.lists||[]).filter(isTodoList).forEach(l=>(l.items||[]).forEach(i=>{ if(!i.done&&typeof i.due==="string"&&i.due<=tm) due.push({l,i}); }));
  if(due.length){ due.sort((a,b)=>a.i.due.localeCompare(b.i.due)); const late=due.filter(x=>x.i.due<today).length;
    rows.push(row("✅",late?`Da fare · ${late} in ritardo`:"Da fare",escapeHtml(due.slice(0,2).map(x=>x.i.text).join(" · ")+(due.length>2?` · e altre ${due.length-2}`:"")),` data-td-list="${due[0].l.id}"`)); }
  box.hidden=!rows.length; if(!rows.length){ box.innerHTML=""; return; }
  const GG=["domenica","lunedì","martedì","mercoledì","giovedì","venerdì","sabato"];
  box.innerHTML=`<div class="hl-head"><span class="hl-title"><span class="hl-title-ic" aria-hidden="true">☀️</span>Oggi</span><span class="hl-sum">${GG[now.getDay()]} ${now.getDate()}</span></div><div class="td-rows">${rows.join("")}</div>`;
  box.querySelectorAll("[data-td-rec]").forEach(b=>b.addEventListener("click",()=>openRecipe(b.dataset.tdRec,b.dataset.tdSlot.split("-").map(Number))));
  box.querySelectorAll("[data-td-list]").forEach(b=>b.addEventListener("click",()=>openListDetail(b.dataset.tdList)));
}
/* NG5 — spese del mese che si sommano giorno per giorno; tratteggiato il mese prima */
function ndCumSVG(){
  const y=viewYear, m=viewMonth, ym=`${y}-${pad2(m+1)}`, pd=new Date(y,m-1,1), pym=`${pd.getFullYear()}-${pad2(pd.getMonth()+1)}`;
  const days=new Date(y,m+1,0).getDate(), pdays=new Date(pd.getFullYear(),pd.getMonth()+1,0).getDate(), now=new Date(), cur=y===now.getFullYear()&&m===now.getMonth(), last=cur?now.getDate():days;
  const cum=(key,n)=>{ const a=new Array(n).fill(0); ndExpensesOf(key).forEach(t=>{ const dd=Number(String(t.date).slice(8,10)); if(dd>=1&&dd<=n) a[dd-1]+=t.amount; }); for(let i=1;i<n;i++) a[i]+=a[i-1]; return a; };
  const A=cum(ym,days).slice(0,last), B=cum(pym,pdays).slice(0,days), max=Math.max(1,...A,...B);
  const w=360,h=200,L=46,R=12,T=16,Bm=30, X=i=>L+i*(w-L-R)/Math.max(1,days-1), Y=v=>T+(1-v/max)*(h-T-Bm);
  const k0=v=>balancesHidden?"••":new Intl.NumberFormat("it-IT",{maximumFractionDigits:0}).format(v)+" €";
  const path=a=>a.map((v,i)=>`${i?"L":"M"}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join("");
  let g=""; [0,0.5,1].forEach(f=>{ const v=max*f, yy=Y(v).toFixed(1); g+=`<line x1="${L}" x2="${w-R}" y1="${yy}" y2="${yy}" stroke="var(--line)" stroke-dasharray="3 4"/><text x="${L-6}" y="${(Number(yy)+4).toFixed(1)}" text-anchor="end" font-size="10.5" fill="var(--ink-soft)">${k0(v)}</text>`; });
  [1,8,15,22,days].forEach(dd=>{ g+=`<text x="${X(dd-1).toFixed(1)}" y="${h-10}" text-anchor="middle" font-size="10.5" fill="var(--ink-soft)">${dd}</text>`; });
  const area=A.length?`${path(A)}L${X(A.length-1).toFixed(1)},${Y(0).toFixed(1)}L${X(0).toFixed(1)},${Y(0).toFixed(1)}Z`:"";
  const lx=X(A.length-1), ly=Y(A[A.length-1]||0), mn=MESI[m].toLowerCase(), pmn=MESI[pd.getMonth()].toLowerCase(), diff=(A[A.length-1]||0)-(B[Math.min(B.length,A.length)-1]||0);
  return `<div class="nd-cum-box"><svg class="chart nd-cum" viewBox="0 0 ${w} ${h}" role="img" aria-label="Spese di ${mn} sommate giorno per giorno: ${k0(A[A.length-1]||0)}; ${pmn} allo stesso giorno ${k0(B[Math.min(B.length,A.length)-1]||0)}">${g}
    <path d="${path(B)}" fill="none" stroke="var(--ink-soft)" stroke-width="1.6" stroke-dasharray="5 4" opacity=".8"/>
    <path d="${area}" fill="var(--emerald)" opacity=".14"/><path d="${path(A)}" fill="none" stroke="var(--emerald)" stroke-width="2.6" stroke-linejoin="round"/>
    <circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="4" fill="var(--emerald)"/></svg>
    <p class="nd-cum-leg"><span class="a">— ${mn}: <b>${k0(A[A.length-1]||0)}</b></span><span class="b">- - ${pmn}${cur?" allo stesso giorno":""}: <b>${k0(B[Math.min(B.length,A.length)-1]||0)}</b></span>${A.length&&B.length?`<span class="${diff>0?"up":"down"}">${diff>0?"▲":"▼"} ${k0(Math.abs(diff))}</span>`:""}</p></div>`;
}
/* da Bilancio: "NOIDUE|12,50|Nome|2026-11-25|Categoria" (o anche solo "12,50 € Nome") */
function parsePastedTx(s){
  s=String(s||"").trim(); if(!s) return null; const parts=s.split("|");
  if(parts.length>=2&&/^(NOIDUE|BILANCIO)$/i.test(parts[0].trim())){ const a=parseAmount(parts[1]); return a>0?{amount:Math.round(a*100)/100,name:(parts[2]||"").trim().slice(0,80),date:/^\d{4}-\d{2}-\d{2}$/.test((parts[3]||"").trim())?parts[3].trim():"",cat:(parts[4]||"").trim().slice(0,60)}:null; }
  const m=/(\d{1,3}(?:[.\s]\d{3})*(?:[,.]\d{1,2})|\d+(?:[,.]\d{1,2})?)/.exec(s); if(!m) return null;
  let raw=m[1].replace(/\s/g,""); if(/,\d{1,2}$/.test(raw)) raw=raw.replace(/\./g,"").replace(",","."); else if(/\.\d{3}$/.test(raw)) raw=raw.replace(/\./g,"");
  const a=Number(raw); if(!(a>0)) return null;
  return {amount:Math.round(a*100)/100,name:s.replace(m[0],"").replace(/[€$£]|EUR/gi,"").replace(/\s+/g," ").replace(/^[\s·:,-]+|[\s·:,-]+$/g,"").slice(0,80),date:"",cat:""};
}
