# MyTravels

Album di viaggio in due versioni con la stessa interfaccia (`www/`):

- **sito web** (`server/` + Docker): accesso con utente e password, album sul server, link di condivisione con scadenza;
- **app Android** (`android/`, Capacitor): album salvati solo sul telefono, icone tonde in Home.

Le due versioni **non si sincronizzano**: si passa dall'app al sito con l'esportazione (vedi sotto).

## Pubblicare il sito con Docker

Non servono comandi né file da copiare: nel pannello Docker crea un progetto (stack), incolla il
contenuto di [`docker-compose.yml`](docker-compose.yml) e premi **Distribuisci**. Sul server non si
compila nulla (non serve nemmeno `git`): viene scaricata l'immagine `ghcr.io/jstplink/mytravels`,
che GitHub costruisce a ogni push su `main` (`.github/workflows/docker.yml`).

Il sito è su `http://INDIRIZZO-DEL-SERVER:8080`. Al primo accesso scrivi un nome utente e una password:
se l'utente non esiste, la pagina propone di crearlo.

**Aggiornare:** fai push su GitHub, aspetta qualche minuto che nella scheda **Actions** il lavoro
*Immagine Docker* diventi verde, poi distribuisci di nuovo. Se il pannello ha l'opzione per scaricare
di nuovo l'immagine (*pull*), attivala.

| Impostazione nel compose | Effetto |
| --- | --- |
| `ALLOW_REGISTRATION` | `"true"`: chiunque apra il sito può creare un utente. **Dopo aver creato i vostri, metti `"false"`** e distribuisci di nuovo. |
| `TRUST_PROXY` | `"true"` solo dietro un proxy https: rende il cookie sicuro e riconosce l'indirizzo di chi si collega. |
| `ports` | il primo numero è la porta del server. |

Se il sito è raggiungibile da Internet usa **https** (reverse proxy o tunnel verso la porta 8080):
con il semplice http la password viaggia in chiaro.

**Dati:** utenti, album e foto sono nel volume `mytravels-data` (cartella `/data` nel contenitore).
Aggiornando restano. Il nome reale del volume dipende dal nome del progetto: **non rinominarlo** e,
se lo elimini dal pannello, non eliminare i volumi. Il volume è la cosa da includere nelle copie di
sicurezza. Non esiste il recupero della password.

## Link di condivisione

Dall'elenco album: tre puntini → **Condividi con un link**. Si sceglie la scadenza (1, 7, 30 giorni,
data e ora a scelta, oppure nessuna). Per ogni link si può cambiare la scadenza o disattivarlo.
Chi riceve il link sfoglia solo quell'album, nell'ultima versione salvata, senza poterlo modificare.

## Portare sul sito gli album del telefono (temporaneo)

1. Installa l'app versione 0.2.0 **sopra** quella vecchia, senza disinstallare.
2. Nell'app, in fondo all'elenco album: **Esporta album per il sito**, poi salva o invia il file `.mytravels`.
3. Sul sito, dopo l'accesso: **Importa album dal telefono** e scegli il file.

Il file contiene tutte le foto: va trattato come privato. A trasferimento finito si possono togliere
`www/js/transfer.js`, il blocco "Trasferimento album" in `www/js/app.js`, i due elementi in
`www/index.html` e i metodi `*Export` del plugin Android.

## Comandi

Sito in locale sul PC: `npm start`, poi apri http://localhost:5178 (i dati finiscono in `data/`).

Nuova build in `builds/` e installazione sul telefono collegato:

```powershell
powershell -ExecutionPolicy Bypass -File tools\build.ps1 -Version 0.2.0 -Install
```

Dopo ogni nuova versione aggiorna la sezione NOVITÀ di `builds/LEGGIMI.txt`.

## Da sapere

- `signing/mytravels.keystore` firma le build: **non cancellarlo**. Con una firma diversa
  Android rifiuta l'aggiornamento e bisognerebbe disinstallare, perdendo gli album.
  È escluso da git (il repository è pubblico): conservane una copia a parte e rimettilo
  in `signing/` per compilare su un altro PC.
- Le build sono di tipo *debug*, adatte al prototipo.
- Nell'app Android album e foto restano solo sul telefono (IndexedDB), senza copia di sicurezza automatica.
- `seafile-ignore.txt` esclude dalla sincronizzazione dipendenze e file temporanei.
  Su un altro PC esegui `npm install` prima di compilare.

## File principali

| File | Contenuto |
| --- | --- |
| `server/` | server web: accesso, dati, link condivisi |
| `www/js/store*.js` | salvataggio sul telefono o sul server |
| `www/js/auth.js`, `share-dialog.js`, `share.js` | accesso, finestra di condivisione, pagina del link |
| `android/.../AlbumWidget.java` | icona tonda di un album in Home |
| `www/js/app.js` | schermate, salvataggio, annulla, cestino, album aperto |
| `www/js/render.js` | impaginazione di copertine e pagine |
| `www/js/flip.js` | sfoglio delle pagine |
| `www/js/gestures.js` | tocco, doppio tocco, scorrimento, trascinamento |
| `www/js/background.js`, `textures.js` | colori, fantasie, emoji |
| `www/js/ui.js` | finestre, ritaglio foto, foto ingrandita |
| `android/.../HomeShortcutsPlugin.java` | collegamento con il telefono: icone, schermo intero, esportazione |
