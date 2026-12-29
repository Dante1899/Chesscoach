import SwiftUI

/// Schachcoach für macOS, iPadOS und iOS.
/// Die App zeigt die mitgelieferte Oberfläche (Ordner „web“) in einer Web-Ansicht an.
/// Sie braucht kein Netzwerk und fordert keine Berechtigungen an.
/// Die Menüs folgen der in der App gewählten Sprache (Deutsch oder Englisch).
@main
struct SchachCoachApp: App {
    @StateObject private var bridge = WebBridge()

    var body: some Scene {
        WindowGroup {
            ZStack {
                CoachWebView(bridge: bridge)
                    .ignoresSafeArea()
                if let problem = bridge.problem {
                    ProblemView(title: bridge.t("Schachcoach konnte nicht starten", "Schachcoach could not start"), text: problem)
                }
            }
            #if os(macOS)
            .frame(minWidth: 860, idealWidth: 1280, minHeight: 600, idealHeight: 820)
            #endif
        }
        .commands {
            CommandGroup(replacing: .newItem) {
                Button(bridge.t("Neue Partie …", "New Game…")) { bridge.send("new") }
                    .keyboardShortcut("n", modifiers: .command)
                Button(bridge.t("Eigene Partie einlesen …", "Import a Game…")) { bridge.send("import") }
                    .keyboardShortcut("o", modifiers: .command)
            }
            CommandGroup(replacing: .undoRedo) {
                Button(bridge.t("Zug zurück", "Take Back Move")) { bridge.send("undo") }
                    .keyboardShortcut("z", modifiers: .command)
            }
            CommandMenu(bridge.t("Partie", "Game")) {
                Button(bridge.t("Tipp", "Hint")) { bridge.send("hint") }
                    .keyboardShortcut("t", modifiers: .command)
                Button(bridge.t("Brett drehen", "Flip Board")) { bridge.send("flip") }
                    .keyboardShortcut("d", modifiers: .command)
                Divider()
                Button(bridge.t("Strategie ansehen", "View Strategy")) { bridge.send("strategy") }
                    .keyboardShortcut("s", modifiers: [.command, .shift])
                Button(bridge.t("Einstellungen …", "Settings…")) { bridge.send("settings") }
                    .keyboardShortcut(",", modifiers: .command)
            }
            CommandGroup(replacing: .help) {
                Button(bridge.t("Notation und Grundlagen", "Notation and Basics")) { bridge.send("help") }
                    .keyboardShortcut("?", modifiers: .command)
            }
        }
    }
}

/// Wird angezeigt, wenn die Oberfläche nicht geladen werden konnte – mit dem Grund, statt eines leeren Fensters.
struct ProblemView: View {
    let title: String
    let text: String

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text(title)
                .font(.title2.bold())
            Text(text)
                .font(.body)
        }
        .padding(24)
        .frame(maxWidth: 560, alignment: .leading)
        .foregroundColor(.white)
        .background(Color(red: 0.12, green: 0.16, blue: 0.18))
        .cornerRadius(14)
        .padding(24)
    }
}
