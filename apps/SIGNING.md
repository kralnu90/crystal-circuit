# Crystal Circuit's Android signing key

Every Android app is signed with a private key. Android will only install an **update** to an app if the update is
signed with the **same key** as the version already on the phone. So this key is the one thing that lets players
update Crystal Circuit for the rest of its life.

**If the key is lost**, no update can ever be installed over the existing app. Players would have to uninstall it
and install a new one, and **uninstalling an Android app deletes its save**. There is no way to recover a lost key,
not from Google, not from GitHub, not from anyone. (This already happened once: the Dev Lab's key only exists
inside its GitHub secret, and GitHub never gives a secret back.)

So: make it once, back it up twice, never make another one for this app.

Nothing secret is ever put in the repository. The key lives on your computer, in your backups, and (encrypted) in
the repository's GitHub secrets, where the build uses it.

## 1. Make the key (once, on your PC)

On Pop!_OS, open a terminal.

1. Install the tool that makes keys (part of Java):

   ```
   sudo apt install openjdk-21-jre-headless
   ```

2. Make the key. This makes one file, `crystal-circuit-release.jks`, in the folder you're in:

   ```
   keytool -genkeypair -v -keystore crystal-circuit-release.jks -alias crystal-circuit -keyalg RSA -keysize 4096 -validity 36500 -dname "CN=Kralnu Games, O=Kralnu Games"
   ```

   It asks for a password twice. Make it long (a few random words is fine), and **write it into your password
   manager straight away**. If it asks a second time for a key password, press Enter to use the same one.

3. Check it worked, and note the fingerprint (you'll need it later for Google, see the end):

   ```
   keytool -list -v -keystore crystal-circuit-release.jks
   ```

   Look for the line starting `SHA256:`.

## 2. Back it up (before doing anything else)

Keep **both** the file and the password in at least **two** separate places, for example:

- your password manager (most can store a file as an attachment, plus the password), **and**
- a USB stick kept at home, or your Kralnu Games Google Drive.

The file is useless without the password, so it's safe in a cloud drive as long as the password isn't stored
next to it in the same place.

## 3. Give it to GitHub (so the builds can sign the app)

1. Turn the key file into text:

   ```
   base64 -w0 crystal-circuit-release.jks > key.txt
   ```

2. On github.com, open **kralnu90/crystal-circuit › Settings › Secrets and variables › Actions**, and press
   **New repository secret** three times:

   | Name | Value |
   |---|---|
   | `CC_KEYSTORE_BASE64` | everything in `key.txt` (open it in a text editor, select all, copy) |
   | `CC_KEYSTORE_PASSWORD` | the password |
   | `CC_KEY_ALIAS` | `crystal-circuit` |

3. Delete `key.txt` (it's the key in another form): `rm key.txt`

From then on, every new version (a change to `version.json` on main) builds a signed APK and publishes it, with the
Linux files, as a GitHub Release.

**Never** commit the `.jks` file, paste the password into a chat (including to Claude), or put either in an email.

## Later: Google's developer verification (decision deferred)

**Decided 21 Dec 2026: not yet.** UK installs work as they are until Google's 2027 rollout, so the fee isn't worth paying now. Revisit before the rollout reaches the UK.


Google plans to require, from 2027, that apps installed from outside the Play Store come from a developer who has
verified their identity with Google. Until then, nothing changes for players in the UK. When it arrives, an app from
an unverified developer will still install, but only after the player turns on developer mode and waits a day,
which most players won't do.

To avoid that, you'd register as a developer in Google's Android Developer Console (a one-time fee, $25 at the time
of writing, plus ID checks), then register the app's package name `com.kralnugames.crystalcircuit` with the
`SHA256` fingerprint from step 1.3 above. It's your call whether and when to do that; nothing in the app needs to
change for it.
