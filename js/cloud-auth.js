/* Retired cloud sign-in. Compatibility for cached older entrypoints. */
(function(){try{localStorage.removeItem('venza-cloud-auth');}catch(e){} window.VenzaAuth={connected:()=>false,disconnect:()=>{}};})();
