/* PixDoko नेपाली UI toggle — translates interface chrome; tool guides stay English */
(function () {
  var NE = {
    "All tools": "सबै टुलहरू", "Guides": "गाइडहरू", "About": "हाम्रो बारेमा",
    "Compress free": "फ्रि कम्प्रेस गर्नुहोस्",
    "Every image tool you need.": "तपाईंलाई चाहिने सबै इमेज टुलहरू।",
    "Free, fast, private.": "फ्रि, छिटो, निजी।",
    "Compress, resize, crop, convert and edit images right in your browser. Nothing is uploaded — your photos never leave your phone or computer.":
      "ब्राउजरमै फोटो कम्प्रेस, रिसाइज, क्रप, कन्भर्ट र एडिट गर्नुहोस्। केही पनि अपलोड हुँदैन — तपाईंका फोटो फोन/कम्प्युटरबाट बाहिर जाँदैनन्।",
    "✓ No sign-up": "✓ साइन-अप चाहिँदैन", "✓ No uploads": "✓ अपलोड हुँदैन",
    "✓ Batch + ZIP": "✓ ब्याच + ZIP", "✓ Works on mobile": "✓ मोबाइलमा चल्छ",
    "Why PixDoko?": "PixDoko किन?", "Popular guides": "लोकप्रिय गाइडहरू",
    "Compress Image": "फोटो कम्प्रेस", "Resize Image": "फोटो रिसाइज",
    "Crop Image": "फोटो क्रप", "Convert Image": "फर्म्याट बदल्नुहोस्",
    "Photo Editor": "फोटो एडिटर", "Upscale Image": "फोटो ठूलो बनाउनुहोस्",
    "Remove Background": "ब्याकग्राउन्ड हटाउनुहोस्", "Watermark Image": "वाटरमार्क",
    "Meme Generator": "मिम बनाउनुहोस्", "Rotate & Flip": "घुमाउनुहोस् / फ्लिप",
    "Blur Face / Plate": "अनुहार / प्लेट ब्लर", "Photo Collage": "फोटो कोलाज",
    "HEIC to JPG": "HEIC बाट JPG", "Image to PDF": "फोटो बाट PDF",
    "QR Code Generator": "QR कोड बनाउनुहोस्", "Favicon Generator": "Favicon बनाउनुहोस्",
    "Merge PDF": "PDF जोड्नुहोस्", "Split PDF": "PDF छुट्याउनुहोस्",
    "Compress PDF": "PDF कम्प्रेस", "PDF to JPG": "PDF बाट JPG",
    "Rotate PDF": "PDF घुमाउनुहोस्",
    "Drop your images here": "फोटो यहाँ छोड्नुहोस्",
    "Select images": "फोटो छान्नुहोस्",
    "Try a sample image": "नमुना फोटोमा प्रयास गर्नुहोस्",
    "Process image": "प्रोसेस गर्नुहोस्", "Download": "डाउनलोड",
    "Download all as ZIP": "सबै ZIP मा डाउनलोड",
    "Process more images": "अरू फोटो प्रोसेस गर्नुहोस्",
    "✅ Done — your images are ready": "✅ सकियो — तपाईंका फोटो तयार छन्",
    "More free tools": "अरू फ्रि टुलहरू",
    "Popular tools": "लोकप्रिय टुलहरू", "More tools": "थप टुलहरू",
    "Company": "कम्पनी", "Contact": "सम्पर्क",
    "Privacy Policy": "गोपनीयता नीति", "Terms of Use": "प्रयोगका सर्तहरू",
    "Advertisement": "विज्ञापन",
    "Guides & Tips": "गाइड र सुझावहरू", "Open tool →": "टुल खोल्नुहोस् →",
    "Read guide →": "गाइड पढ्नुहोस् →", "All tools": "सबै टुलहरू",
    "Short, practical answers for creators, shops and students.":
      "क्रिएटर, पसल र विद्यार्थीका लागि छोटा, व्यावहारिक जवाफहरू।"
  };
  var EN = {};
  Object.keys(NE).forEach(function (k) { EN[NE[k]] = k; });
  function apply(lang) {
    var dict = lang === "ne" ? NE : EN;
    document.querySelectorAll("a,h1,h2,h3,p,span,button,summary,li,small,div").forEach(function (el) {
      if (el.children.length) return;
      var t = el.textContent.trim();
      if (dict[t]) el.textContent = dict[t];
    });
    var hero = document.querySelector(".hero h1");
    if (hero && lang === "ne")
      hero.innerHTML = "तपाईंलाई चाहिने सबै इमेज टुलहरू।<br><em>फ्रि, छिटो, निजी।</em>";
    if (hero && lang !== "ne")
      hero.innerHTML = "Every image tool you need.<br><em>Free, fast, private.</em>";
    var q = document.getElementById("toolSearch");
    if (q) q.placeholder = lang === "ne"
      ? "🔍 टुल खोज्नुहोस् — \"heic\", \"pdf\", \"वाटरमार्क\"…"
      : "🔍 Search tools — try \"heic\", \"pdf\", \"watermark\"…";
    var btn = document.getElementById("langBtn");
    if (btn) btn.textContent = lang === "ne" ? "English" : "नेपाली";
    document.documentElement.lang = lang === "ne" ? "ne" : "en";
  }
  var lang = localStorage.getItem("pixdoko-lang") || "en";
  if (lang === "ne") apply("ne");
  var btn = document.getElementById("langBtn");
  if (btn) btn.addEventListener("click", function () {
    lang = lang === "ne" ? "en" : "ne";
    localStorage.setItem("pixdoko-lang", lang);
    apply(lang);
  });
})();
