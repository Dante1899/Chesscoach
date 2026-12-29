import SwiftUI
import WebKit

/// Verbindet Menübefehle mit der Oberfläche. Es werden nur feste Befehlswörter weitergereicht.
@MainActor
final class WebBridge: ObservableObject {
    weak var webView: WKWebView?
    /// Wenn gesetzt, zeigt die App diesen Text über der Web-Ansicht an (statt eines leeren Fensters).
    @Published var problem: String?
    /// Sprache der Menüs: „de“ oder „en“. Startwert ist die Sprache des Geräts;
    /// danach meldet die Oberfläche die in der App gewählte Sprache.
    @Published var language: String = WebBridge.deviceLanguage()

    static func deviceLanguage() -> String {
        let first = Locale.preferredLanguages.first?.lowercased() ?? "de"
        return first.hasPrefix("de") ? "de" : "en"
    }

    /// Wählt den Text in der aktuellen Sprache.
    func t(_ de: String, _ en: String) -> String {
        language == "en" ? en : de
    }
    private static let commands: Set<String> = ["new", "undo", "hint", "flip", "settings", "strategy", "help", "import"]

    func send(_ command: String) {
        guard Self.commands.contains(command) else { return }
        webView?.evaluateJavaScript("window.SchachCoach && window.SchachCoach.command('\(command)')", completionHandler: nil)
    }
}

/// Liefert die Dateien aus dem Ordner „web“ im App-Paket unter schachcoach://app/ aus.
/// Zugriffe außerhalb dieses Ordners werden abgelehnt.
final class BundleSchemeHandler: NSObject, WKURLSchemeHandler {
    static let scheme = "schachcoach"
    static let startURL = URL(string: "schachcoach://app/index.html")!

    /// Die Seite darf nur eigene Dateien laden und keinerlei Verbindungen aufbauen.
    private static let contentSecurityPolicy = [
        "default-src 'none'",
        // 'wasm-unsafe-eval' erlaubt nur das Übersetzen von WebAssembly (Stockfish), kein eval von JavaScript.
        "script-src 'self' schachcoach: 'wasm-unsafe-eval'",
        "style-src 'self' schachcoach:",
        "img-src 'self' schachcoach:",
        "font-src 'self' schachcoach:",
        "worker-src 'self' schachcoach:",
        // Nur Dateien aus dem eigenen Paket (Stockfish lädt seine .wasm-Datei nach); kein Netzwerk.
        "connect-src 'self' schachcoach:",
        "base-uri 'none'",
        "form-action 'none'",
        "frame-ancestors 'none'",
    ].joined(separator: "; ")

    /// Eigene, engere Regeln für das Stockfish-Programm (fremder Code, GPL-3.0): Es darf nur
    /// seine eigene .wasm-Datei aus dem Paket laden und sonst nichts.
    private static let engineSecurityPolicy = [
        "default-src 'none'",
        "script-src 'self' schachcoach: 'wasm-unsafe-eval'",
        "connect-src 'self' schachcoach:",
    ].joined(separator: "; ")

    private let root: URL

    init(root: URL) {
        self.root = root.standardizedFileURL
    }

    func webView(_ webView: WKWebView, start urlSchemeTask: WKURLSchemeTask) {
        guard let url = urlSchemeTask.request.url else {
            urlSchemeTask.didFailWithError(URLError(.badURL))
            return
        }
        var path = url.path
        if path.isEmpty || path == "/" { path = "/index.html" }
        let fileURL = root.appendingPathComponent(String(path.dropFirst())).standardizedFileURL
        guard fileURL.path.hasPrefix(root.path + "/"), let data = try? Data(contentsOf: fileURL) else {
            urlSchemeTask.didFailWithError(URLError(.fileDoesNotExist))
            return
        }
        var headers = [
            "Content-Type": Self.mimeType(for: fileURL.pathExtension.lowercased()),
            "Content-Length": String(data.count),
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
        ]
        if fileURL.pathExtension.lowercased() == "html" {
            headers["Content-Security-Policy"] = Self.contentSecurityPolicy
            headers["Referrer-Policy"] = "no-referrer"
        } else if fileURL.pathExtension.lowercased() == "js", path.hasPrefix("/stockfish/") {
            headers["Content-Security-Policy"] = Self.engineSecurityPolicy
        }
        guard let response = HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: headers) else {
            urlSchemeTask.didFailWithError(URLError(.cannotParseResponse))
            return
        }
        urlSchemeTask.didReceive(response)
        urlSchemeTask.didReceive(data)
        urlSchemeTask.didFinish()
    }

    func webView(_ webView: WKWebView, stop urlSchemeTask: WKURLSchemeTask) {
        // Die Dateien werden sofort vollständig ausgeliefert; es gibt nichts abzubrechen.
    }

    private static func mimeType(for ext: String) -> String {
        switch ext {
        case "html": return "text/html; charset=utf-8"
        case "css": return "text/css; charset=utf-8"
        case "js": return "text/javascript; charset=utf-8"
        case "json": return "application/json; charset=utf-8"
        case "svg": return "image/svg+xml"
        case "png": return "image/png"
        case "woff2": return "font/woff2"
        case "wasm": return "application/wasm"
        case "txt": return "text/plain; charset=utf-8"
        default: return "application/octet-stream"
        }
    }
}

/// Die Web-Ansicht mit dem Schachcoach. Fremde Adressen werden nie geöffnet.
struct CoachWebView {
    let bridge: WebBridge

    @MainActor
    final class Coordinator: NSObject, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
        private let bridge: WebBridge
        private var terminations = 0
        private var finished = false

        init(bridge: WebBridge) {
            self.bridge = bridge
        }

        /// Die Oberfläche meldet die gewählte Sprache. Angenommen werden nur die beiden festen Werte.
        func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
            guard message.name == CoachWebView.messageName,
                  let body = message.body as? [String: Any],
                  let lang = body["lang"] as? String else { return }
            let next = (lang == "en") ? "en" : "de"
            if bridge.language != next { bridge.language = next }
        }

        func webView(_ webView: WKWebView,
                     decidePolicyFor navigationAction: WKNavigationAction,
                     decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            let allowed = navigationAction.request.url?.scheme == BundleSchemeHandler.scheme
            decisionHandler(allowed ? .allow : .cancel)
        }

        func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
            finished = true
            // Kurz warten, dann prüfen, ob die Oberfläche wirklich gestartet ist.
            let bridge = self.bridge
            Task { @MainActor [weak webView] in
                try? await Task.sleep(nanoseconds: 2_500_000_000)
                guard let webView = webView else { return }
                webView.evaluateJavaScript(CoachWebView.probeScript) { result, error in
                    let text = (result as? String) ?? ""
                    if text.hasPrefix("ok") {
                        bridge.problem = nil
                    } else {
                        let detail = text.isEmpty
                            ? (error?.localizedDescription ?? bridge.t("keine Angabe", "no details"))
                            : String(text.dropFirst(3))
                        bridge.problem = bridge.t("Die Seite wurde geladen, aber das Programm ist nicht gestartet.",
                                                  "The page was loaded, but the program did not start.") + "\n\n" + detail
                    }
                }
            }
        }

        /// Meldet sich, wenn nach einigen Sekunden gar nichts geladen wurde (sonst bliebe das Fenster einfach leer).
        func startWatchdog() {
            let bridge = self.bridge
            Task { @MainActor [weak self] in
                try? await Task.sleep(nanoseconds: 6_000_000_000)
                guard let self = self, !self.finished, bridge.problem == nil else { return }
                bridge.problem = bridge.t("Die Web-Ansicht hat nach sechs Sekunden noch nichts geladen.",
                                          "The web view has not loaded anything after six seconds.")
                    + "\n\n" + Coordinator.sandboxHint(bridge)
            }
        }

        static func sandboxHint(_ bridge: WebBridge) -> String {
            bridge.t(
                "Auf dem Mac liegt das meist an der App-Sandbox: In Xcode unter „Signing & Capabilities“ "
                    + "muss bei „App Sandbox“ der Punkt „Outgoing Connections (Client)“ angehakt sein. "
                    + "Die Web-Ansicht des Systems startet sonst nicht, auch wenn die App selbst keine Verbindung aufbaut.",
                "On the Mac this is usually caused by the App Sandbox: in Xcode under “Signing & Capabilities”, "
                    + "“Outgoing Connections (Client)” must be checked for “App Sandbox”. "
                    + "Otherwise the system web view does not start, even though the app itself never opens a connection.")
        }

        func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
            report(error)
        }

        func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
            report(error)
        }

        func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
            // Der Spielstand liegt im lokalen Speicher; nach einem Neustart des Inhalts geht es nahtlos weiter.
            terminations += 1
            if terminations <= 2 {
                webView.load(URLRequest(url: BundleSchemeHandler.startURL))
            } else {
                bridge.problem = bridge.t("Die Web-Ansicht wurde vom System mehrfach beendet.",
                                          "The system terminated the web view several times.")
                    + "\n\n" + Coordinator.sandboxHint(bridge)
            }
        }

        #if os(macOS)
        /// „Datei wählen“ beim Einlesen einer eigenen Partie: Auf dem Mac muss die App den Auswahldialog
        /// selbst zeigen. Gelesen wird nur die eine Datei, die der Nutzer auswählt.
        func webView(_ webView: WKWebView,
                     runOpenPanelWith parameters: WKOpenPanelParameters,
                     initiatedByFrame frame: WKFrameInfo,
                     completionHandler: @escaping ([URL]?) -> Void) {
            let panel = NSOpenPanel()
            panel.canChooseFiles = true
            panel.canChooseDirectories = false
            panel.allowsMultipleSelection = false
            panel.begin { response in
                completionHandler(response == .OK ? panel.urls : nil)
            }
        }
        #endif

        private func report(_ error: Error) {
            let e = error as NSError
            if e.domain == NSURLErrorDomain && e.code == NSURLErrorCancelled { return }
            bridge.problem = bridge.t("Die Oberfläche konnte nicht geladen werden.", "The interface could not be loaded.")
                + "\n\n\(e.localizedDescription)\n(\(e.domain) \(e.code))"
        }
    }

    @MainActor
    func makeCoordinator() -> Coordinator {
        Coordinator(bridge: bridge)
    }

    /// Name des Kanals, über den die Oberfläche die gewählte Sprache meldet.
    fileprivate static let messageName = "schachcoach"

    /// Sammelt Fehlermeldungen der Seite, damit sie bei einem Startproblem angezeigt werden können.
    fileprivate static let errorCollector = """
    window.__scErrors = [];
    window.addEventListener('error', function (e) {
      var t = e.message || (e.target && (e.target.src || e.target.href)) || 'Unbekannter Fehler';
      if (e.filename) { t += ' (' + String(e.filename).split('/').pop() + ':' + e.lineno + ')'; }
      if (window.__scErrors.length < 8) { window.__scErrors.push(String(t)); }
    }, true);
    """

    fileprivate static let probeScript = """
    (function () {
      var errors = (window.__scErrors || []).join('\\n');
      return (window.SchachCoach ? 'ok ' : 'no ') + (errors || 'Keine Fehlermeldung der Seite.');
    })()
    """

    @MainActor
    fileprivate func makeWebView(coordinator: Coordinator) -> WKWebView {
        let configuration = WKWebViewConfiguration()
        let root = (Bundle.main.resourceURL ?? Bundle.main.bundleURL).appendingPathComponent("web", isDirectory: true)
        configuration.setURLSchemeHandler(BundleSchemeHandler(root: root), forURLScheme: BundleSchemeHandler.scheme)
        configuration.websiteDataStore = .default()
        configuration.defaultWebpagePreferences.allowsContentJavaScript = true
        configuration.userContentController.addUserScript(
            WKUserScript(source: Self.errorCollector, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        configuration.userContentController.add(coordinator, name: Self.messageName)

        if !FileManager.default.fileExists(atPath: root.appendingPathComponent("index.html").path) {
            let bridge = self.bridge
            Task { @MainActor in
                bridge.problem = bridge.t(
                    "Im App-Paket fehlt der Ordner „web“ mit der Oberfläche.\n\n"
                        + "Bitte den Projektordner vollständig entpacken (die Ordner „native“ und „web“ müssen nebeneinander liegen) "
                        + "und in Xcode neu bauen (Product > Clean Build Folder, dann Run).",
                    "The app bundle is missing the “web” folder with the interface.\n\n"
                        + "Please unpack the project folder completely (the folders “native” and “web” must sit side by side) "
                        + "and rebuild in Xcode (Product > Clean Build Folder, then Run).")
            }
        }

        let webView = WKWebView(frame: .zero, configuration: configuration)
        webView.navigationDelegate = coordinator
        webView.uiDelegate = coordinator
        // Web-Inspektor in der Debug-Fassung; die Eigenschaft gibt es erst ab Xcode 14.3.
        #if DEBUG && compiler(>=5.8)
        if #available(macOS 13.3, iOS 16.4, *) {
            webView.isInspectable = true
        }
        #endif
        webView.allowsBackForwardNavigationGestures = false
        webView.allowsLinkPreview = false
        #if os(iOS)
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.scrollView.bounces = false
        webView.isOpaque = false
        webView.backgroundColor = .systemBackground
        #endif
        bridge.webView = webView
        webView.load(URLRequest(url: BundleSchemeHandler.startURL))
        coordinator.startWatchdog()
        return webView
    }
}

#if os(macOS)
extension CoachWebView: NSViewRepresentable {
    func makeNSView(context: Context) -> WKWebView {
        makeWebView(coordinator: context.coordinator)
    }

    func updateNSView(_ nsView: WKWebView, context: Context) {}
}
#else
extension CoachWebView: UIViewRepresentable {
    func makeUIView(context: Context) -> WKWebView {
        makeWebView(coordinator: context.coordinator)
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}
}
#endif
