import { useSyncExternalStore } from 'react'

// Idiomas de la interfaz (docs/transversal/idiomas.md). Un idioma es un archivo `src/locales/<código>.json`: añadirlo no toca el código.
//   · Modelo «gettext»: la clave es el propio texto en español → `t('Cuenta')`. Lo que no tenga traducción se ve en español; los nombres
//     que pone el usuario pasan por `t()` sin cambiar. Con variables: `t('Pieza de {n} objetos', { n })`; con plural: `tn('{n} objeto', '{n} objetos', n)`.
//   · `src/locales/es.json` es el registro de todos los textos (lo regenera `node tools/idiomas/registro.mjs`); `tools/idiomas/comprobar.py` mide cada idioma.
//   · La página de inicio (`home/`) conserva de momento su tabla `TEXTS` de abajo (es/en/fr); se migrará a este formato.
// La preferencia de idioma es una comodidad del navegador (no es un dato del jugador): va en localStorage; sin ella, el idioma del navegador.
// `xx` es un idioma de pruebas (no sale en el selector): rodea cada texto con ⟦ ⟧ para ver a simple vista lo que falta por traducir.

const metas = import.meta.glob('./locales/*.json', { eager: true, import: '_meta' })
const cargadores = import.meta.glob('./locales/*.json')   // perezoso: solo se descarga el idioma activo
const codigo = (ruta) => ruta.match(/\/([^/]+)\.json$/)[1]
const META = Object.fromEntries(Object.entries(metas).map(([r, m]) => [m?.code ?? codigo(r), { short: m?.short ?? codigo(r).toUpperCase(), name: m?.name ?? codigo(r), dir: m?.dir ?? 'ltr', status: m?.status ?? 'ready' }]))
/** [[código, siglas, nombre en su idioma, estado]]: el español primero, el resto por código. */
export const LANGS = Object.entries(META).sort(([a], [b]) => (a === 'es' ? -1 : b === 'es' ? 1 : a.localeCompare(b))).map(([c, m]) => [c, m.short, m.name, m.status])
const KEY = 'avatar3d.lang'

const TEXTS = {
  tagline: {
    es: ['Crea personajes.', 'Construye mundos.', 'Cuenta historias.'],
    en: ['Create characters.', 'Build worlds.', 'Tell stories.'],
    fr: ['Crée des personnages.', 'Bâtis des mondes.', 'Raconte des histoires.'],
  },
  sub: {
    es: 'Diseña tu avatar, levanta escenarios y dirígelos como una película. Todo en tu navegador.',
    en: 'Design your avatar, raise whole stages and direct them like a film. All in your browser.',
    fr: 'Dessine ton avatar, monte des décors et mets-les en scène comme un film. Tout dans ton navigateur.',
  },
  enter: { es: 'Entrar', en: 'Sign in', fr: 'Se connecter' },
  create: { es: 'Crear cuenta', en: 'Create account', fr: 'Créer un compte' },
  admin: { es: 'Modo administrador', en: 'Administrator mode', fr: 'Mode administrateur' },
  adminHint: { es: 'Taller sin cuenta, solo en este equipo', en: 'Workshop without an account, on this machine only', fr: 'Atelier sans compte, uniquement sur cet appareil' },
  back: { es: '← Volver', en: '← Back', fr: '← Retour' },
  name: { es: 'Nombre de jugador', en: 'Player name', fr: 'Nom de joueur' },
  password: { es: 'Contraseña', en: 'Password', fr: 'Mot de passe' },
  password2: { es: 'Repite la contraseña', en: 'Repeat the password', fr: 'Répète le mot de passe' },
  loginTitle: { es: 'Vuelve a tu mundo', en: 'Back to your world', fr: 'Retrouve ton monde' },
  registerTitle: { es: 'Empieza tu mundo', en: 'Start your world', fr: 'Commence ton monde' },
  email: { es: 'Correo electrónico', en: 'Email', fr: 'Adresse e-mail' },
  nameOrEmail: { es: 'Nombre o correo', en: 'Name or email', fr: 'Nom ou e-mail' },
  registerNote: {
    es: 'Te enviaremos un enlace para confirmar tu correo; caduca en una hora. Lo necesitarás para recuperar la contraseña si la olvidas y para crear y comerciar objetos.',
    en: 'We will email you a link to confirm your address; it expires in one hour. You will need it to recover your password if you forget it, and to create and trade objects.',
    fr: 'Nous t’enverrons un lien pour confirmer ton adresse ; il expire au bout d’une heure. Il te servira à récupérer ton mot de passe si tu l’oublies, et à créer et échanger des objets.',
  },
  gateTitle: { es: 'Confirma tu correo', en: 'Confirm your email', fr: 'Confirme ton e-mail' },
  gateSent: { es: 'Te hemos enviado un enlace a {email}. Ábrelo para entrar: caduca en una hora y, si no lo usas, el correo queda libre para otra persona.', en: 'We sent a link to {email}. Open it to get in: it expires in one hour and, if unused, the address is released for someone else.', fr: 'Nous avons envoyé un lien à {email}. Ouvre-le pour entrer : il expire au bout d’une heure et, sans usage, l’adresse est libérée pour quelqu’un d’autre.' },
  gateSpam: { es: 'Mira también la carpeta de spam. Esta pantalla se abre sola cuando lo confirmas, aunque sea desde otro dispositivo.', en: 'Check your spam folder too. This screen continues by itself once you confirm, even from another device.', fr: 'Regarde aussi les spams. Cet écran continue tout seul quand tu confirmes, même depuis un autre appareil.' },
  gateNeed: { es: 'Para entrar necesitamos un correo tuyo. Escríbelo y te enviamos el enlace de confirmación.', en: 'We need your email to let you in. Enter it and we will send you the confirmation link.', fr: 'Il nous faut ton e-mail pour entrer. Saisis-le et nous t’enverrons le lien de confirmation.' },
  gateResend: { es: 'Reenviar enlace', en: 'Resend link', fr: 'Renvoyer le lien' },
  gateCheck: { es: 'Ya lo he confirmado', en: 'I have confirmed it', fr: 'C’est confirmé' },
  gateWrong: { es: '¿Te equivocaste de correo?', en: 'Wrong email address?', fr: 'Mauvaise adresse ?' },
  gateSend: { es: 'Enviar enlace', en: 'Send link', fr: 'Envoyer le lien' },
  gateOk: { es: 'Listo: te hemos escrito un enlace nuevo.', en: 'Done: we sent you a new link.', fr: 'C’est fait : nous t’avons envoyé un nouveau lien.' },
  gateNot: { es: 'Todavía no está confirmado: abre el enlace del correo.', en: 'Not confirmed yet: open the link in the email.', fr: 'Pas encore confirmé : ouvre le lien de l’e-mail.' },
  gateExit: { es: 'Salir', en: 'Sign out', fr: 'Se déconnecter' },
  verifiedOk: { es: 'Correo confirmado. ¡Ya puedes entrar!', en: 'Email confirmed. You can sign in now!', fr: 'E-mail confirmé. Tu peux te connecter !' },
  verifyBad: { es: 'El enlace de confirmación no es válido o ha caducado. Entra y pide uno nuevo.', en: 'The confirmation link is not valid or has expired. Sign in and ask for a new one.', fr: 'Le lien de confirmation n’est pas valide ou a expiré. Connecte-toi et demandes-en un nouveau.' },
  newPassword: { es: 'Contraseña nueva', en: 'New password', fr: 'Nouveau mot de passe' },
  forgotLink: { es: '¿Olvidaste tu contraseña?', en: 'Forgot your password?', fr: 'Mot de passe oublié ?' },
  forgotTitle: { es: 'Recupera tu contraseña', en: 'Recover your password', fr: 'Récupère ton mot de passe' },
  forgotNote: { es: 'Escribe el correo de tu cuenta y te enviaremos un enlace para elegir otra contraseña (caduca en una hora).', en: 'Enter your account email and we will send you a link to choose a new password (it expires in one hour).', fr: 'Saisis l’e-mail de ton compte et nous t’enverrons un lien pour choisir un nouveau mot de passe (il expire au bout d’une heure).' },
  forgotSend: { es: 'Enviar enlace', en: 'Send link', fr: 'Envoyer le lien' },
  forgotSent: { es: 'Si ese correo tiene una cuenta confirmada, te hemos enviado un enlace. Mira también el spam.', en: 'If that email has a confirmed account, we sent you a link. Check your spam folder too.', fr: 'Si cet e-mail a un compte confirmé, nous t’avons envoyé un lien. Regarde aussi les spams.' },
  resetTitle: { es: 'Elige una contraseña nueva', en: 'Choose a new password', fr: 'Choisis un nouveau mot de passe' },
  resetSave: { es: 'Guardar contraseña', en: 'Save password', fr: 'Enregistrer' },
  resetDone: { es: 'Contraseña cambiada. Se han cerrado las demás sesiones: entra con la nueva.', en: 'Password changed. All other sessions were closed: sign in with the new one.', fr: 'Mot de passe changé. Les autres sessions ont été fermées : connecte-toi avec le nouveau.' },
  errResetLink: { es: 'El enlace no es válido o ha caducado. Pide uno nuevo desde «¿Olvidaste tu contraseña?».', en: 'The link is not valid or has expired. Ask for a new one with “Forgot your password?”.', fr: 'Le lien n’est pas valide ou a expiré. Demandes-en un nouveau avec « Mot de passe oublié ? ».' },
  acceptPre: { es: 'Acepto las', en: 'I accept the', fr: 'J’accepte les' },
  acceptAnd: { es: 'y la', en: 'and the', fr: 'et la' },
  terms: { es: 'condiciones de uso', en: 'terms of use', fr: 'conditions d’utilisation' },
  privacy: { es: 'política de privacidad', en: 'privacy policy', fr: 'politique de confidentialité' },
  errTerms: { es: 'Debes aceptar las condiciones y la política de privacidad.', en: 'You must accept the terms and the privacy policy.', fr: 'Tu dois accepter les conditions et la politique de confidentialité.' },
  or: { es: 'o', en: 'or', fr: 'ou' },
  googleNew: { es: 'Primera vez con {email}: elige tu nombre de jugador para crear la cuenta.', en: 'First time with {email}: choose your player name to create the account.', fr: 'Première fois avec {email} : choisis ton nom de joueur pour créer le compte.' },
  errGoogle: { es: 'Google no pudo verificar tu identidad.', en: 'Google could not verify your identity.', fr: 'Google n’a pas pu vérifier ton identité.' },
  errGoogleLoad: { es: 'No se pudo cargar Google. Entra con tu contraseña.', en: 'Google could not be loaded. Sign in with your password.', fr: 'Google n’a pas pu être chargé. Connecte-toi avec ton mot de passe.' },
  errSuspended: { es: 'Esta cuenta está suspendida.', en: 'This account is suspended.', fr: 'Ce compte est suspendu.' },
  errEmail: { es: 'Escribe un correo válido.', en: 'Enter a valid email address.', fr: 'Saisis une adresse e-mail valide.' },
  errTakenMail: { es: 'Ese correo ya tiene una cuenta: entra con él. Si es tuyo y se registró otra persona sin confirmarlo, queda libre pasada una hora.', en: 'That email already has an account: sign in with it. If it is yours and someone else registered it without confirming, it is freed after an hour.', fr: 'Cet e-mail a déjà un compte : connecte-toi avec. S’il est à toi et que quelqu’un l’a saisi sans le confirmer, il est libéré au bout d’une heure.' },
  errName: { es: 'El nombre debe tener de 3 a 24 letras, números, guion o guion bajo.', en: 'The name needs 3 to 24 letters, digits, hyphens or underscores.', fr: 'Le nom doit avoir de 3 à 24 lettres, chiffres, tirets ou tirets bas.' },
  errPass: { es: 'La contraseña debe tener al menos 10 caracteres y no ser de las más comunes.', en: 'The password needs at least 10 characters and must not be a common one.', fr: 'Le mot de passe doit avoir au moins 10 caractères et ne pas être trop courant.' },
  errSame: { es: 'Las contraseñas no coinciden.', en: 'The passwords do not match.', fr: 'Les mots de passe ne correspondent pas.' },
  errCreds: { es: 'Nombre, correo o contraseña incorrectos.', en: 'Wrong name, email or password.', fr: 'Nom, e-mail ou mot de passe incorrect.' },
  errTaken: { es: 'Ese nombre ya está en uso.', en: 'That name is already taken.', fr: 'Ce nom est déjà pris.' },
  errWait: { es: 'Demasiados intentos. Espera un momento.', en: 'Too many attempts. Please wait a moment.', fr: 'Trop de tentatives. Patiente un instant.' },
  errServer: { es: 'El servidor no pudo atender la petición. Inténtalo de nuevo.', en: 'The server could not handle the request. Please try again.', fr: 'Le serveur n’a pas pu traiter la demande. Réessaie.' },
  errNet: { es: 'No se pudo conectar con el servidor.', en: 'Could not reach the server.', fr: 'Impossible de joindre le serveur.' },
  working: { es: 'Un momento…', en: 'One moment…', fr: 'Un instant…' },
  feat1t: { es: 'Tu avatar', en: 'Your avatar', fr: 'Ton avatar' },
  feat1: { es: 'Cara y cuerpo a tu medida: formas, peinados, ropa y emociones.', en: 'Face and body made to measure: shapes, hair, clothes and emotions.', fr: 'Visage et corps sur mesure : formes, coiffures, tenues et émotions.' },
  feat2t: { es: 'Tus objetos', en: 'Your objects', fr: 'Tes objets' },
  feat2: { es: 'Piezas simples y formas curvas para armar desde una silla hasta un galeón.', en: 'Simple parts and curved shapes to build anything from a chair to a galleon.', fr: 'Pièces simples et formes courbes pour tout construire, d’une chaise à un galion.' },
  feat3t: { es: 'Tus mundos', en: 'Your worlds', fr: 'Tes mondes' },
  feat3: { es: 'Más de 40 tipos de objetos, islas flotantes y escenarios de cualquier época.', en: 'Over 40 kinds of objects, floating islands and stages from any era.', fr: 'Plus de 40 types d’objets, des îles flottantes et des décors de toutes les époques.' },
  feat4t: { es: 'Tus posturas', en: 'Your postures', fr: 'Tes postures' },
  feat4: { es: 'Una postura es un conjunto de ángulos: del karate al baile, ya hechas o con deslizadores.', en: 'A posture is a set of angles: from karate to dance, ready-made or with sliders.', fr: 'Une posture est un ensemble d’angles : du karaté à la danse, toutes faites ou avec des curseurs.' },
  poseFams: {
    es: { base: 'Posturas base', karate: 'Karate', punch: 'Golpe de puño', kick: 'Patada', dance: 'Paso de baile' },
    en: { base: 'Base postures', karate: 'Karate', punch: 'Punch', kick: 'Kick', dance: 'Dance step' },
    fr: { base: 'Postures de base', karate: 'Karaté', punch: 'Coup de poing', kick: 'Coup de pied', dance: 'Pas de danse' },
  },
  danceNames: { es: {}, en: { Pollito: 'Chicken', Caballo: 'Horse', Zombi: 'Zombie' }, fr: { Pollito: 'Poulet', Caballo: 'Cheval', Zombi: 'Zombie' } },
  poseNames: {
    es: { rest: 'Reposo', tpose: 'Cruz (T)', apose: 'A-pose', attention: 'Atención' },
    en: { rest: 'Rest', tpose: 'T-pose', apose: 'A-pose', attention: 'Attention' },
    fr: { rest: 'Repos', tpose: 'Croix (T)', apose: 'A-pose', attention: 'Garde-à-vous' },
  },
  joints: {
    es: { arR: 'Brazo der. al lado', arL: 'Brazo izq. al lado', afR: 'Brazo der. adelante', afL: 'Brazo izq. adelante', eR: 'Codo der.', eL: 'Codo izq.', lfR: 'Pierna der. adelante', lfL: 'Pierna izq. adelante', abdR: 'Pierna der. abierta', abdL: 'Pierna izq. abierta', kR: 'Rodilla der.', kL: 'Rodilla izq.', tb: 'Tronco inclinado', tl: 'Tronco de lado', tt: 'Giro del torso', hy: 'Giro de cadera', hh: 'Giro de cabeza', hp: 'Cabeza asiente', hl: 'Cabeza ladeada' },
    en: { arR: 'Right arm, sideways', arL: 'Left arm, sideways', afR: 'Right arm, forward', afL: 'Left arm, forward', eR: 'Right elbow', eL: 'Left elbow', lfR: 'Right leg, forward', lfL: 'Left leg, forward', abdR: 'Right leg, out', abdL: 'Left leg, out', kR: 'Right knee', kL: 'Left knee', tb: 'Torso bend', tl: 'Torso lean', tt: 'Torso twist', hy: 'Hip twist', hh: 'Head turn', hp: 'Head nod', hl: 'Head tilt' },
    fr: { arR: 'Bras droit, de côté', arL: 'Bras gauche, de côté', afR: 'Bras droit, devant', afL: 'Bras gauche, devant', eR: 'Coude droit', eL: 'Coude gauche', lfR: 'Jambe droite, devant', lfL: 'Jambe gauche, devant', abdR: 'Jambe droite, écartée', abdL: 'Jambe gauche, écartée', kR: 'Genou droit', kL: 'Genou gauche', tb: 'Buste penché', tl: 'Buste de côté', tt: 'Torsion du buste', hy: 'Rotation du bassin', hh: 'Tête tournée', hp: 'Tête qui acquiesce', hl: 'Tête inclinée' },
  },
  feat5t: { es: 'Tus acciones', en: 'Your actions', fr: 'Tes actions' },
  feat5: { es: 'Caminar, correr, saltar, saludar, girarse: verbos que el avatar sabe hacer.', en: 'Walk, run, jump, wave, turn: verbs the avatar knows how to do.', fr: 'Marcher, courir, sauter, saluer, se tourner : des verbes que l’avatar sait faire.' },
  actionGroups: {
    es: { proc: 'Se calcula en cada instante', gesture: 'Hecha con posturas', seq: 'Hecha con 5 posturas encadenadas' },
    en: { proc: 'Computed at every instant', gesture: 'Made of postures', seq: 'Made of 5 chained postures' },
    fr: { proc: 'Calculée à chaque instant', gesture: 'Faite de postures', seq: 'Faite de 5 postures enchaînées' },
  },
  actionNames: {
    es: { walk: 'Caminar', jog: 'Trotar', run: 'Correr', sneak: 'Ir sigiloso', jump: 'Saltar', wave: 'Saludar', turn: 'Girarse hacia alguien', route: 'Seguir una ruta', bow: 'Reverencia', nod: 'Asentir', shake: 'Negar', point: 'Señalar', crouch: 'Agacharse', kick: 'Patada frontal (mae-geri)', punch: 'Golpe de puño (oi-zuki)' },
    en: { walk: 'Walk', jog: 'Jog', run: 'Run', sneak: 'Sneak', jump: 'Jump', wave: 'Wave', turn: 'Turn towards someone', route: 'Follow a route', bow: 'Bow', nod: 'Nod', shake: 'Shake the head', point: 'Point', crouch: 'Crouch', kick: 'Front kick (mae-geri)', punch: 'Punch (oi-zuki)' },
    fr: { walk: 'Marcher', jog: 'Trotter', run: 'Courir', sneak: 'Avancer furtivement', jump: 'Sauter', wave: 'Saluer', turn: 'Se tourner vers quelqu’un', route: 'Suivre un trajet', bow: 'Salut', nod: 'Acquiescer', shake: 'Nier', point: 'Montrer', crouch: 'S’accroupir', kick: 'Coup de pied frontal (mae-geri)', punch: 'Coup de poing (oi-zuki)' },
  },
  feat6t: { es: 'Tus coreografías', en: 'Your choreographies', fr: 'Tes chorégraphies' },
  feat6: { es: 'Uno o varios avatares encadenan posturas: una kata, bailes a coro o en canon.', en: 'One or several avatars chain postures: a kata, dances in chorus or in canon.', fr: 'Un ou plusieurs avatars enchaînent des postures : un kata, des danses en chœur ou en canon.' },
  choreoNames: {
    es: { kata: 'Kata Ananku', ymca: 'YMCA a coro', viral: 'Pasos virales a la vez', canon: 'Disco en canon' },
    en: { kata: 'Ananku kata', ymca: 'YMCA in chorus', viral: 'Viral steps at once', canon: 'Disco in canon' },
    fr: { kata: 'Kata Ananku', ymca: 'YMCA en chœur', viral: 'Pas viraux en même temps', canon: 'Disco en canon' },
  },
  kataTitle: { es: 'Kata Ananku', en: 'Ananku kata', fr: 'Kata Ananku' },
  feat7t: { es: 'Tus historias', en: 'Your stories', fr: 'Tes histoires' },
  feat7: { es: 'Camina, salta, gesticula, dirige la cámara y ponle guion.', en: 'Walk, jump, gesture, direct the camera and script it.', fr: 'Marche, saute, gesticule, dirige la caméra et écris le scénario.' },
  feat8t: { es: 'Tu taller', en: 'Your workshop', fr: 'Ton atelier' },
  feat8: { es: 'Misiones que te enseñan, planos para construir y un mercado entre jugadores.', en: 'Missions that teach you, blueprints to build from and a market between players.', fr: 'Des missions qui t’apprennent, des plans à construire et un marché entre joueurs.' },
  acts: { es: ['Forma de la cabeza', 'Peinado', 'Ropa', 'Emociones', 'Cuerpo', 'Postura'], en: ['Head shape', 'Hairstyle', 'Clothes', 'Emotions', 'Body', 'Pose'], fr: ['Forme de la tête', 'Coiffure', 'Tenue', 'Émotions', 'Corps', 'Posture'] },
  objCats: {
    es: { furniture: 'Muebles', structures: 'Estructuras', nature: 'Naturaleza', devices: 'Aparatos', animals: 'Animales', vehicles: 'Vehículos', curves: 'Formas curvas' },
    en: { furniture: 'Furniture', structures: 'Structures', nature: 'Nature', devices: 'Devices', animals: 'Animals', vehicles: 'Vehicles', curves: 'Curved shapes' },
    fr: { furniture: 'Meubles', structures: 'Structures', nature: 'Nature', devices: 'Appareils', animals: 'Animaux', vehicles: 'Véhicules', curves: 'Formes courbes' },
  },
  objNames: {
    es: { chair: 'Silla', sofa: 'Sofá', column: 'Columna', stairs: 'Escalera', pine: 'Pino', rock: 'Roca', campfire: 'Hoguera', tv: 'Televisor', lamp: 'Lámpara', horse: 'Caballo', car: 'Coche', boat: 'Barca', plane: 'Avioneta', lathe: 'Torno', hull: 'Casco', tube: 'Tubo', pill: 'Forma redondeada', block: 'Bloque', wall: 'Pared', platform: 'Tarima' },
    en: { chair: 'Chair', sofa: 'Sofa', column: 'Column', stairs: 'Stairs', pine: 'Pine', rock: 'Rock', campfire: 'Campfire', tv: 'Television', lamp: 'Lamp', horse: 'Horse', car: 'Car', boat: 'Boat', plane: 'Plane', lathe: 'Lathe', hull: 'Hull', tube: 'Tube', pill: 'Rounded shape', block: 'Block', wall: 'Wall', platform: 'Platform' },
    fr: { chair: 'Chaise', sofa: 'Canapé', column: 'Colonne', stairs: 'Escalier', pine: 'Pin', rock: 'Rocher', campfire: 'Feu de camp', tv: 'Téléviseur', lamp: 'Lampe', horse: 'Cheval', car: 'Voiture', boat: 'Barque', plane: 'Avion', lathe: 'Tour', hull: 'Coque', tube: 'Tube', pill: 'Forme arrondie', block: 'Bloc', wall: 'Mur', platform: 'Plateforme' },
  },
  pieceNames: {
    es: { galeon: 'Galeón español', iglesia: 'Iglesia', cohete: 'Cohete', biplano: 'Biplano', templo: 'Templo griego', constelacion: 'Constelación' },
    en: { galeon: 'Spanish galleon', iglesia: 'Church', cohete: 'Rocket', biplano: 'Biplane', templo: 'Greek temple', constelacion: 'Constellation' },
    fr: { galeon: 'Galion espagnol', iglesia: 'Église', cohete: 'Fusée', biplano: 'Biplan', templo: 'Temple grec', constelacion: 'Constellation' },
  },
  assembling: { es: 'Armando', en: 'Assembling', fr: 'Assemblage' },
  basePart: { es: 'Objeto base', en: 'Base object', fr: 'Objet de base' },
  kataWords: {
    en: [['Rei inicial', 'Opening rei'], ['Rei final', 'Closing rei'], ['firmes', 'standing'], ['reverencia', 'bow'], ['se incorpora', 'rising'], ['izq.', 'left'], ['der.', 'right'], ['giro', 'turn']],
    fr: [['Rei inicial', 'Rei d’ouverture'], ['Rei final', 'Rei de clôture'], ['firmes', 'debout'], ['reverencia', 'salut'], ['se incorpora', 'se redresse'], ['izq.', 'gauche'], ['der.', 'droite'], ['giro', 'demi-tour']],
    es: [],
  },
  building: { es: 'Ejecutando el plano', en: 'Running the blueprint', fr: 'Exécution du plan' },
  soon: { es: 'Próximamente', en: 'Coming soon', fr: 'Bientôt' },
  home: { es: '← Inicio', en: '← Home', fr: '← Accueil' },
  // la exposición de cada tarjeta de abajo (Home.jsx): titular, introducción y cuatro puntos. Solo lo que ya existe en el juego,
  // salvo el taller, que está marcado «próximamente» porque todavía es un diseño (docs/transversal/creaciones_y_misiones.md)
  topics: {
    es: {
      avatar: { head: 'Hazlo exactamente a tu medida', intro: 'Cada avatar se construye pieza a pieza. Lo que ves cambiar aquí se controla con deslizadores.',
        points: ['10 formas de cabeza, 7 peinados y rasgos sueltos: nariz, orejas, cejas, ojos, boca, bigote y barba.', 'Un cuerpo articulado, con ropa, colores y proporciones propias.', 'Emociones, parpadeo y habla: la cara reacciona.', 'Posturas, secuencias de movimiento y hasta seis avatares en la misma escena.'] },
      objects: { head: 'Todo se construye con piezas simples', intro: 'Empieza con los objetos base y mira cómo con ellos se arman cosas complejas.',
        points: ['Más de 40 tipos de objetos base: muebles, estructuras, naturaleza, aparatos, animales y vehículos.', 'Formas curvas: torno, casco, tubo y formas redondeadas, y bloques que se afinan, se curvan y se retuercen.', 'Todo se ajusta con parámetros, se agrupa en piezas y se guarda.', 'Una pieza cuenta como un solo objeto aunque lleve decenas: un galeón son 58.'] },
      worlds: { head: 'Levanta mundos enteros', intro: 'Cada mundo se levanta desde un piso vacío, objeto a objeto. Mira cómo se construyen.',
        points: ['Más de 40 escenarios listos: bosques, ciudades antiguas, templos, puertos, interiores…', 'Más de 40 tipos de objetos —muebles, vehículos, animales, fuego y agua que se mueve— que se apoyan, caen y dan luz.', 'Islas flotantes que se desplazan solas y llevan a quien va encima.', 'Cada construcción queda grabada como un plano que se reproduce paso a paso, como lo que ves ahora; también puedes agrupar en piezas y deshacer.'] },
      poses: { head: 'Una postura es un conjunto de ángulos', intro: 'Brazos, codos, piernas, rodillas, tronco, cadera y cabeza, todos en un mismo instante.',
        points: ['Hay posturas hechas: las de base, las diez del karate, golpes de puño, patadas y pasos de baile.', 'Mira cómo cambian los ángulos de una postura a otra, a la derecha.', 'Se crean con deslizadores, se guardan en un archivo y se encadenan en secuencias.', 'El avatar no tiene manos ni dedos: los gestos de mano se aproximan con el brazo y el codo.'] },
      actions: { head: 'Verbos que el avatar sabe hacer', intro: 'Algunas acciones se calculan en cada instante; otras son cadenas de posturas con su tiempo.',
        points: ['Caminar, trotar, correr e ir sigiloso, con los pies fijos al suelo: la marcha se calcula, no es una animación grabada.', 'Saltar, saludar, girarse hacia alguien y seguir una ruta de hasta 10 puntos marcados con el ratón.', 'Los gestos (reverencia, asentir, negar, señalar, agacharse) y los golpes y patadas son cadenas de posturas con su tiempo.', 'Se manejan con el teclado (W, A, D, Mayús y Espacio) o desde un guion con tiempos.'] },
      dance: { head: 'Coreografías con uno o varios avatares', intro: 'Posturas encadenadas con su tiempo: a coro, a la vez o en canon.',
        points: ['Una coreografía es una secuencia de posturas; cada avatar tiene la suya y pueden empezar juntos o con retraso (canon).', 'Aquí: la kata Ananku (28 pasos; versión nuestra, no la oficial de Jyoshinmon), el YMCA a coro, tres pasos virales a la vez y un disco en canon.', 'La cámara salta entre los encuadres guardados en la escena.', 'Las posturas se crean con deslizadores y las secuencias se guardan en un archivo. Música: todavía no.'] },
      stories: { head: 'Dirígelo como una película', intro: 'Tus avatares se mueven; tú decides cómo contarlo.',
        points: ['Caminan, trotan, corren, saltan o van con sigilo, por rutas que marcas con el ratón.', 'Gestos, giros hacia otros personajes y bocas que cantan.', 'Un guion con eventos en el tiempo y una cámara con encuadres y recorridos.', 'Tus tomas se exportan a vídeo (de momento con una herramienta aparte).'] },
      workshop: { head: 'Un taller con recompensas', intro: 'Lo que viene: aprender jugando y crear cosas con valor propio.',
        points: ['Misiones que te enseñan a jugar y te dan recompensas.', 'Planos para construir objetos complejos con materiales.', 'Todo lo que crees lleva tu código de creador.', 'Un mercado para vender tus diseños y tratos directos entre jugadores.'] },
    },
    en: {
      avatar: { head: 'Make it exactly yours', intro: 'Every avatar is built piece by piece. Everything you see changing here is driven by sliders.',
        points: ['10 head shapes, 7 hairstyles and separate features: nose, ears, brows, eyes, mouth, moustache and beard.', 'An articulated body with its own clothes, colours and proportions.', 'Emotions, blinking and speech: the face reacts.', 'Poses, movement sequences and up to six avatars in the same scene.'] },
      objects: { head: 'Everything is built from simple parts', intro: 'Start with the base objects and watch how complex things are assembled from them.',
        points: ['Over 40 kinds of base objects: furniture, structures, nature, devices, animals and vehicles.', 'Curved shapes: lathe, hull, tube and rounded shapes, plus blocks that taper, bend and twist.', 'Everything is tuned with parameters, grouped into pieces and saved.', 'A piece counts as a single object however many it holds: a galleon is 58.'] },
      worlds: { head: 'Raise whole worlds', intro: 'Every world rises from an empty floor, object by object. Watch them being built.',
        points: ['Over 40 ready-made stages: forests, ancient cities, temples, harbours, interiors…', 'Over 40 kinds of objects —furniture, vehicles, animals, fire and moving water— that rest on each other, fall and give light.', 'Floating islands that drift on their own and carry whoever stands on them.', 'Every build is recorded as a blueprint that replays step by step, like what you see now; you can also group into pieces and undo.'] },
      poses: { head: 'A posture is a set of angles', intro: 'Arms, elbows, legs, knees, torso, hips and head, all at the same instant.',
        points: ['There are ready-made postures: the basics, the ten karate stances, punches, kicks and dance steps.', 'Watch the angles change from one posture to the next, on the right.', 'They are made with sliders, saved to a file and chained into sequences.', 'The avatar has no hands or fingers: hand gestures are approximated with the arm and elbow.'] },
      actions: { head: 'Verbs the avatar knows how to do', intro: 'Some actions are computed at every instant; others are chains of postures with their timing.',
        points: ['Walk, jog, run and sneak, with the feet planted on the ground: the gait is computed, not a recorded animation.', 'Jump, wave, turn towards someone and follow a route of up to 10 points marked with the mouse.', 'Gestures (bow, nod, shake, point, crouch) and punches and kicks are chains of postures with their timing.', 'They are driven with the keyboard (W, A, D, Shift and Space) or from a timed script.'] },
      dance: { head: 'Choreographies with one or several avatars', intro: 'Postures chained with their timing: in chorus, at once or in canon.',
        points: ['A choreography is a sequence of postures; each avatar has its own and they can start together or with a delay (canon).', 'Here: the Ananku kata (28 steps; our own version, not the official Jyoshinmon one), YMCA in chorus, three viral steps at once and a disco in canon.', 'The camera jumps between the shots saved in the scene.', 'Postures are made with sliders and sequences are saved to a file. Music: not yet.'] },
      stories: { head: 'Direct it like a film', intro: 'Your avatars move; you decide how to tell it.',
        points: ['They walk, jog, run, jump or sneak, along routes you mark with the mouse.', 'Gestures, turning towards other characters and mouths that sing.', 'A script of timed events and a camera with shots and tracks.', 'Export your takes to video (for now with a separate tool).'] },
      workshop: { head: 'A workshop with rewards', intro: 'What is coming: learn by playing and make things with value of their own.',
        points: ['Missions that teach you to play and give you rewards.', 'Blueprints to build complex objects from materials.', 'Everything you make carries your creator code.', 'A market to sell your designs and direct deals between players.'] },
    },
    fr: {
      avatar: { head: 'Fais-le entièrement à ton image', intro: 'Chaque avatar se construit pièce par pièce. Tout ce que tu vois changer ici se règle avec des curseurs.',
        points: ['10 formes de tête, 7 coiffures et des traits à part : nez, oreilles, sourcils, yeux, bouche, moustache et barbe.', 'Un corps articulé, avec ses vêtements, ses couleurs et ses proportions.', 'Émotions, clignement et parole : le visage réagit.', 'Postures, séquences de mouvement et jusqu’à six avatars dans la même scène.'] },
      objects: { head: 'Tout se construit avec des pièces simples', intro: 'Commence par les objets de base et vois comment on en assemble des choses complexes.',
        points: ['Plus de 40 types d’objets de base : meubles, structures, nature, appareils, animaux et véhicules.', 'Formes courbes : tour, coque, tube et formes arrondies, et des blocs qui s’affinent, se courbent et se tordent.', 'Tout se règle avec des paramètres, se regroupe en pièces et se sauvegarde.', 'Une pièce compte pour un seul objet même si elle en contient des dizaines : un galion en compte 58.'] },
      worlds: { head: 'Bâtis des mondes entiers', intro: 'Chaque monde sort d’un sol vide, objet par objet. Regarde-les se construire.',
        points: ['Plus de 40 décors prêts : forêts, cités antiques, temples, ports, intérieurs…', 'Plus de 40 types d’objets —meubles, véhicules, animaux, feu et eau en mouvement— qui se posent, tombent et éclairent.', 'Des îles flottantes qui dérivent seules et portent ceux qui s’y tiennent.', 'Chaque construction est enregistrée comme un plan qui se rejoue pas à pas, comme ce que tu vois ; tu peux aussi regrouper en pièces et annuler.'] },
      poses: { head: 'Une posture est un ensemble d’angles', intro: 'Bras, coudes, jambes, genoux, buste, bassin et tête, tous au même instant.',
        points: ['Il y a des postures toutes faites : les bases, les dix du karaté, des coups de poing, des coups de pied et des pas de danse.', 'Regarde les angles changer d’une posture à l’autre, à droite.', 'On les crée avec des curseurs, on les enregistre dans un fichier et on les enchaîne en séquences.', 'L’avatar n’a ni mains ni doigts : les gestes de la main sont approchés avec le bras et le coude.'] },
      actions: { head: 'Des verbes que l’avatar sait faire', intro: 'Certaines actions sont calculées à chaque instant ; d’autres sont des chaînes de postures avec leur durée.',
        points: ['Marcher, trotter, courir et avancer furtivement, les pieds posés au sol : la marche est calculée, ce n’est pas une animation enregistrée.', 'Sauter, saluer, se tourner vers quelqu’un et suivre un trajet de jusqu’à 10 points marqués à la souris.', 'Les gestes (salut, acquiescer, nier, montrer, s’accroupir) et les coups de poing et de pied sont des chaînes de postures avec leur durée.', 'On les pilote au clavier (W, A, D, Maj et Espace) ou depuis un scénario chronométré.'] },
      dance: { head: 'Des chorégraphies à un ou plusieurs avatars', intro: 'Des postures enchaînées avec leur durée : en chœur, en même temps ou en canon.',
        points: ['Une chorégraphie est une séquence de postures ; chaque avatar a la sienne et ils peuvent démarrer ensemble ou avec un décalage (canon).', 'Ici : le kata Ananku (28 pas ; notre propre version, pas l’officielle de Jyoshinmon), YMCA en chœur, trois pas viraux en même temps et un disco en canon.', 'La caméra saute entre les cadrages enregistrés dans la scène.', 'Les postures se créent avec des curseurs et les séquences s’enregistrent dans un fichier. Musique : pas encore.'] },
      stories: { head: 'Mets-le en scène comme un film', intro: 'Tes avatars bougent ; toi, tu décides comment le raconter.',
        points: ['Ils marchent, trottent, courent, sautent ou avancent furtivement, sur des trajets tracés à la souris.', 'Gestes, demi-tours vers d’autres personnages et bouches qui chantent.', 'Un scénario d’événements chronométrés et une caméra avec cadrages et travellings.', 'Exporte tes prises en vidéo (pour l’instant avec un outil à part).'] },
      workshop: { head: 'Un atelier avec des récompenses', intro: 'À venir : apprendre en jouant et créer des choses qui ont leur propre valeur.',
        points: ['Des missions qui t’apprennent à jouer et te récompensent.', 'Des plans pour construire des objets complexes avec des matériaux.', 'Tout ce que tu crées porte ton code de créateur.', 'Un marché pour vendre tes créations et des échanges directs entre joueurs.'] },
    },
  },
  version: { es: 'Versión de prueba', en: 'Test version', fr: 'Version d’essai' },
  now: { es: 'En pantalla', en: 'Now showing', fr: 'À l’écran' },
  noWebgl: { es: 'Tu navegador no puede mostrar el 3D, así que el fondo es una imagen fija. Para verlo vivo, activa la aceleración por hardware o prueba con otro navegador.', en: 'Your browser cannot show 3D, so the background is a still image. To see it live, enable hardware acceleration or try another browser.', fr: 'Ton navigateur ne peut pas afficher la 3D : le fond est une image fixe. Pour le voir animé, active l’accélération matérielle ou essaie un autre navigateur.' },
  loading: { es: 'Preparando el escenario…', en: 'Setting the stage…', fr: 'Mise en place du décor…' },
}

const norm = (l) => (l === 'xx' || LANGS.some(([k]) => k === l) ? l : null)
function initial() {
  try { const s = norm(localStorage.getItem(KEY)); if (s) return s } catch { /* sin almacenamiento */ }
  for (const l of navigator.languages?.length ? navigator.languages : [navigator.language || 'es']) {
    const n = norm(l) ?? norm(String(l).slice(0, 2).toLowerCase())   // pt-BR → pt
    if (n) return n
  }
  return 'es'
}

let current = initial()
let rev = 0                                // sube al cambiar de idioma o al llegar un paquete: lo que lo escucha vuelve a dibujarse
const listeners = new Set()
const notify = () => { rev++; listeners.forEach((f) => f()) }
const packs = {}                           // código → { texto español → traducción }
const cargando = new Set()

function aplicaIdioma() {
  if (typeof document === 'undefined') return
  document.documentElement.lang = current
  document.documentElement.dir = META[current]?.dir ?? 'ltr'
}
function cargaPaquete(code) {
  if (code === 'es' || code === 'xx' || packs[code] || cargando.has(code)) return
  const f = cargadores[`./locales/${code}.json`]; if (!f) return
  cargando.add(code)
  f().then((m) => { packs[code] = m.default ?? m }).catch(() => {}).finally(() => { cargando.delete(code); notify() })
}
cargaPaquete(current); aplicaIdioma()

export function setLang(l) {
  const n = norm(l); if (!n || n === current) return
  current = n
  try { localStorage.setItem(KEY, n) } catch { /* sin almacenamiento */ }
  cargaPaquete(n); aplicaIdioma(); notify()
}
const subscribe = (f) => { listeners.add(f); return () => listeners.delete(f) }

const busca = (texto) => {   // idioma → idioma base (pt-BR → pt); el español es el propio texto
  const base = current.split('-')[0]
  return packs[current]?.[texto] ?? (base !== current ? packs[base]?.[texto] : undefined)
}
const pone = (s, vars) => (vars ? s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m)) : s)
const marca = (s) => (current === 'xx' ? `⟦${s}⟧` : s)

/** Texto de la interfaz en el idioma actual. `texto` es el original en español (o un nombre del usuario: pasa sin cambiar). `vars` sustituye {nombre}. */
export function t(texto, vars) {
  if (typeof texto !== 'string') return texto
  const v = busca(texto)
  return marca(pone(typeof v === 'string' ? v : (v?.other ?? texto), vars))
}
/** Marca un texto como traducible sin traducirlo ahora (constantes de módulo y mensajes de error que se guardan y se muestran luego con `t(valor)`); es el `N_` de gettext. */
export const N_ = (texto) => texto

/** Plural: `tn('{n} objeto', '{n} objetos', n)`; la clave es la forma singular. El paquete trae { one, other, few, … } según las reglas del idioma. */
export function tn(uno, otros, n, vars) {
  const v = busca(uno)
  let s
  if (v && typeof v === 'object') s = v[new Intl.PluralRules(current === 'xx' ? 'es' : current).select(n)] ?? v.other ?? otros
  else s = typeof v === 'string' ? v : (n === 1 ? uno : otros)
  return marca(pone(s, { n, ...vars }))
}
/** Números y fechas según el idioma. */
export const fmt = {
  number: (n, o) => new Intl.NumberFormat(current === 'xx' ? 'es' : current, o).format(n),
  date: (d, o) => new Intl.DateTimeFormat(current === 'xx' ? 'es' : current, o).format(d),
  list: (a, o) => new Intl.ListFormat(current === 'xx' ? 'es' : current, o).format(a),
}

/** Texto `key` de la tabla de la página de inicio en el idioma `lang` (el español si falta). Las listas (p. ej. `tagline`) se devuelven tal cual. */
export const tr = (key, lang = current) => TEXTS[key]?.[lang] ?? TEXTS[key]?.es ?? key

/** Dirección de un texto legal (`condiciones` o `privacidad`) en el idioma `lang`; el servidor cae en español si ese idioma no la tiene (deploy/nginx.conf). */
export const legalUrl = (page, lang = current) => `/legal/${lang}/${page}.html`

/** Idioma actual y funciones: `{ lang, setLang, t }`; el componente se vuelve a dibujar al cambiar de idioma o al llegar su paquete. */
export function useLang() {
  useSyncExternalStore(subscribe, () => rev)
  return { lang: current, setLang, t: (key) => tr(key, current) }
}
