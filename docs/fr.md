# Blauberg / Vents

VMC Blauberg VentoExpert

Pilotez votre VMC Blauberg VentoExpert (aussi vendue sous la marque Vents) depuis Gladys, **en local** : Gladys dialogue avec l'appareil en UDP sur votre réseau, sans compte cloud.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes.
2. Cherchez **Blauberg / Vents** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Ouvrez l'onglet **Configuration** et renseignez :

- **Adresse IP** : l'adresse locale de la VMC (réservez-lui une adresse fixe dans votre box).
- **Identifiant** et **Mot de passe** : valeurs d'usine `DEFAULT_DEVICEID` et `1111` ; saisissez les vôtres si vous les avez changées dans l'application Vents.
- **Port UDP** : 4000 sauf modification.
- **Intervalle de rafraîchissement** : fréquence de lecture (une minute minimum).

Le bouton **Tester la connexion** vérifie que la VMC répond.

## Appareils

Un appareil, **Blauberg VentoExpert**, apparaît dans la découverte dès que l'adresse IP est renseignée. Il comprend : Marche/Arrêt, Vitesse (1-3), Vitesse manuelle (%), Mode (ventilation, récupération de chaleur, insufflation) et deux capteurs en lecture seule : Filtre à remplacer et Alarme.

## Scènes et tableaux de bord

- **Déclencheurs** : _Filtre à remplacer_ et _Alarme de la VMC_ (alarme ou avertissement, filtrable par niveau). Ils se déclenchent à l'apparition de l'alerte, pas à chaque lecture.
- **Actions** : allumer/éteindre, régler la vitesse, régler le mode, rafraîchir l'état.
- **Widget** _VMC_ : marche, vitesse, mode, filtre et alarme, avec boutons Marche/Arrêt et vitesses 1 à 3.

## Remarques

- La VMC doit être joignable depuis la machine de Gladys sur le port UDP 4000 (même réseau, sans isolation des clients Wi-Fi).
- Les numéros de paramètres suivent le protocole public de Blauberg ; certains modèles ne gèrent pas tous les paramètres, ceux non gérés sont simplement ignorés.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-blauberg-vents/issues).
