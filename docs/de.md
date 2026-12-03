# Blauberg / Vents

Blauberg VentoExpert Lüftung

Steuern Sie Ihre Blauberg VentoExpert Lüftung (auch unter der Marke Vents verkauft) aus Gladys, **lokal**: Gladys spricht per UDP im Heimnetz mit dem Gerät, ohne Cloud-Konto.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Blauberg / Vents** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: die Integration erscheint in der Liste.

## Konfiguration

Öffnen Sie den Tab **Konfiguration** und tragen Sie ein:

- **IP-Adresse**: die lokale Adresse des Geräts (im Router fest vergeben).
- **Geräte-ID** und **Passwort**: Werkseinstellungen sind `DEFAULT_DEVICEID` und `1111`; verwenden Sie Ihre eigenen Werte, falls in der Vents-App geändert.
- **UDP-Port**: 4000, sofern nicht geändert.
- **Aktualisierungsintervall**: wie oft das Gerät gelesen wird (mindestens eine Minute).

Mit **Verbindung testen** prüfen Sie, ob das Gerät antwortet.

## Geräte

Ein Gerät, **Blauberg VentoExpert**, erscheint in der Erkennung, sobald die IP-Adresse gesetzt ist. Es bietet: Ein/Aus, Stufe (1-3), manuelle Geschwindigkeit (%), Modus (Lüftung, Wärmerückgewinnung, Zuluft) sowie zwei Sensoren: Filter wechseln und Alarm.

## Szenen und Dashboards

- **Auslöser**: _Filter muss gewechselt werden_ und _Lüftungsalarm_ (Alarm oder Warnung, nach Stufe filterbar). Sie lösen beim Auftreten der Meldung aus, nicht bei jedem Lesen.
- **Aktionen**: ein-/ausschalten, Stufe einstellen, Modus einstellen, Status aktualisieren.
- **Widget** _Lüftung_: Betrieb, Stufe, Modus, Filter und Alarm, mit Tasten Ein/Aus und Stufe 1-3.

## Hinweise

- Das Gerät muss vom Gladys-Rechner über UDP-Port 4000 erreichbar sein (gleiches Netz, keine Client-Isolation im WLAN).
- Die Parameternummern folgen dem öffentlichen Blauberg-Protokoll; manche Modelle unterstützen nicht alle Parameter, nicht unterstützte werden einfach ausgelassen.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-blauberg-vents/issues).
