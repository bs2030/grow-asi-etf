/* Cookie-free, privacy-first visit counter (GoatCounter).
   To activate:
   1. Create a free non-commercial account at https://www.goatcounter.com
   2. Set GOATCOUNTER_CODE below to your site code (e.g. "growasietf")
   No cookies, no personal data, tracks pageviews and referral sources. */

(function () {
  "use strict";

  var GOATCOUNTER_CODE = ""; // Replace with your GoatCounter subdomain code when created

  if (!GOATCOUNTER_CODE) return;

  var script = document.createElement("script");
  script.async = true;
  script.src = "https://gc.zgo.at/count.js";
  script.setAttribute("data-goatcounter", "https://" + GOATCOUNTER_CODE + ".goatcounter.com/count");
  document.head.appendChild(script);
})();
