# MyTravels

Album di viaggio: la stessa interfaccia (`www/`) come **sito web** (`server/` + Docker) e come **app Android**
(`android/`, Capacitor). Album e foto stanno sul server. Nella schermata di accesso dell'app si sceglie
**https** (predefinito) o **http** e si scrive solo l'indirizzo (es. `album.esempio.it`, o
`192.168.1.20:8005` con http in casa). Senza collegamento al server l'app non può mostrare gli album.

Nelle **⚙ Impostazioni** si cambiano nome utente e password (cambiando password gli altri dispositivi
vengono scollegati).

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
- L'app accetta anche server in semplice http (utile in casa). In quel caso password e foto viaggiano
  in chiaro: fuori dalla rete di casa usa https.
- `seafile-ignore.txt` esclude dalla sincronizzazione dipendenze e file temporanei.
  Su un altro PC esegui `npm install` prima di compilare.

## File principali

| File | Contenuto |
| --- | --- |
| `server/` | server web: accesso, dati, link condivisi |
| `www/js/store.js`, `api.js` | album e foto sul server |
| `www/js/settings.js` | nome utente e password |
| `www/js/textures*.js` | le fantasie degli sfondi, disegnate via codice |
| `www/js/auth.js`, `share-dialog.js`, `share.js` | accesso, finestra di condivisione, pagina del link |
| `android/.../AlbumWidget.java` | icona tonda di un album in Home |
| `www/js/app.js` | schermate, salvataggio, annulla, cestino, album aperto |
| `www/js/modules.js` | tipi di modulo e conversione delle pagine vecchie |
| `www/js/module-editor.js` | menu "Aggiungi" e modifica dei moduli |
| `www/js/decorations.js` | i disegni delle decorazioni (SVG scritti a mano) |
| `www/book.css` | bordo e carta dell'album |
| `www/js/render.js` | impaginazione di copertine e pagine |
| `www/js/flip.js` | sfoglio delle pagine |
| `www/js/gestures.js` | tocco, doppio tocco, scorrimento, trascinamento |
| `www/js/background.js` | menu di colori, fantasie, emoji |
| `www/js/ui.js` | finestre, ritaglio foto, foto ingrandita |
| `android/.../HomeShortcutsPlugin.java` | collegamento con il telefono: icone, schermo intero, condivisione |
