// Gaya untuk Navbar.jsx (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const styleSheet = `
    .main-navbar{position:fixed;top:0;left:0;right:0;z-index:1000;background-color:#0f172a;color:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 10px rgba(0,0,0,.1);height:88px;padding:0 24px;font-family:'Inter',sans-serif}
    .nav-content{display:flex;align-items:center;justify-content:space-between;width:100%;max-width:1400px}
    .logo-container{display:flex;align-items:center;text-decoration:none;color:#fff;flex-shrink:0}.logo-container img{height:65px;margin-right:10px}
    
    .desktop-menu{display:none; align-items:center; gap: 24px; margin-left: auto;}
    .nav-links-group{display:flex;align-items:center;gap:20px}
    .nav-actions-group{display:flex;align-items:center;gap:16px}
    
    .nav-link{color:#e2e8f0;text-decoration:none;font-weight:500;padding:8px 0;font-size:1rem;position:relative;transition:color .2s}.nav-link:hover{color:#fff}
    .nav-link::after{content:'';position:absolute;bottom:-5px;left:0;width:100%;height:2px;background-color:#3b82f6;transform:scaleX(0);transition:transform .2s ease-in-out;transform-origin:center}
    .nav-link.active{color:#fff;font-weight:600}.nav-link.active::after{transform:scaleX(1)}
    
    /* CSS evoting telah dihapus dari nav-button */
    .nav-button{padding:8px 16px;border-radius:6px;text-decoration:none;font-weight:700;font-size:.9rem;transition:all .2s ease}.nav-button.login{background-color:#2563eb;color:#fff}.nav-button.login:hover{background-color:#1d4ed8;transform:translateY(-1px)}
    
    .profile-container{position:relative}.profile-button{cursor:pointer;background:0 0;border:none;padding:0}.profile-button img,.profile-button .profile-initial{width:45px;height:45px;border-radius:50%;object-fit:cover;border:2px solid #3b82f6}.profile-button .profile-initial{background-color:#334155;display:flex;justify-content:center;align-items:center;color:#e2e8f0;font-weight:700;font-size:1.2rem}
    .profile-dropdown-menu{position:absolute;top:60px;right:0;background-color:#fff;border-radius:8px;box-shadow:0 4px 15px rgba(0,0,0,.15);z-index:1001;width:250px;overflow:hidden;animation:fadeIn .2s ease-out}.dropdown-header{padding:15px;border-bottom:1px solid #f3f4f6}.dropdown-name{margin:0;font-weight:600;color:#1f2737}.dropdown-email{margin:0;font-size:12px;color:#6b7280}.dropdown-item{display:block;padding:12px 20px;text-decoration:none;color:#1f2737;font-weight:500}.dropdown-item:hover{background-color:#f3f4f6}.dropdown-item.logout{width:100%;border:none;background:0 0;text-align:left;font-family:inherit;font-size:inherit;cursor:pointer}.profile-dropdown-menu hr{margin:0;border:none;border-top:1px solid #f3f4f6}
    .nav-dropdown-container{position:relative;padding-bottom:20px;margin-bottom:-20px}
    .nav-dropdown-toggle{display:flex;align-items:center;gap:6px;background:0 0;border:none;color:#e2e8f0;cursor:pointer;font-family:'Inter',sans-serif;font-size:1rem;font-weight:500;padding:8px 0}.nav-dropdown-toggle:hover{color:#fff}.nav-dropdown-toggle svg{transition:transform .2s}.nav-dropdown-container:hover .nav-dropdown-toggle svg{transform:rotate(180deg)}.nav-dropdown-menu{position:absolute;top:100%;left:50%;transform:translateX(-50%);background-color:#fff;border-radius:8px;box-shadow:0 4px 15px rgba(0,0,0,.15);z-index:1001;width:240px;overflow:hidden;padding:8px 0;animation:fadeIn .2s ease-out}@keyframes fadeIn{from{opacity:0;transform:translateY(-10px)}to{opacity:1;transform:translateY(0)}}
    .mobile-hamburger{display:block;background:0 0;border:none;color:#fff;cursor:pointer;padding:10px;z-index:1002}.mobile-hamburger .line{display:block;width:24px;height:2px;background-color:#fff;margin:5px 0;transition:all .3s ease-in-out}.mobile-hamburger.open .line:nth-child(1){transform:translateY(7px) rotate(45deg)}.mobile-hamburger.open .line:nth-child(2){opacity:0}.mobile-hamburger.open .line:nth-child(3){transform:translateY(-7px) rotate(-45deg)}
    .mobile-menu-overlay{position:fixed;top:0;left:0;right:0;bottom:0;background-color:rgba(0,0,0,.5);z-index:998;opacity:0;pointer-events:none;transition:opacity .3s ease-in-out}
    .mobile-menu-overlay.open{opacity:1;pointer-events:auto}
    .mobile-menu-container{position:fixed;top:0;right:0;width:300px;height:100%;background-color:#0f172a;box-shadow:-5px 0 15px rgba(0,0,0,.2);z-index:999;transform:translateX(100%);transition:transform .3s ease-in-out;display:flex;flex-direction:column}
    .mobile-menu-container.open{transform:translateX(0)}
    .mobile-menu-scroll{overflow-y:auto;padding:100px 30px 30px}
    .mobile-link{color:#e2e8f0;text-decoration:none;font-size:1.1rem;font-weight:500;padding:10px 0;display:block}.mobile-link.sub-link{padding-left:16px;font-size:1rem;color:#cbd5e0}.mobile-link.active{color:#3b82f6;font-weight:600}.mobile-link.logout{color:#ef4444}.mobile-menu-heading{color:#94a3b8;font-size:.9rem;text-transform:uppercase;margin-top:16px;margin-bottom:4px}.mobile-menu-container hr{width:100%;border:none;border-top:1px solid #334155}
    
    .nav-link,.nav-dropdown-toggle{white-space:nowrap}
    /* Menu tertutup tidak boleh bisa difokus keyboard / dibaca pembaca layar (dulu hanya digeser keluar layar) */
    .mobile-menu-container{visibility:hidden;transition:transform .3s ease-in-out,visibility 0s linear .3s}
    .mobile-menu-container.open{visibility:visible;transition:transform .3s ease-in-out,visibility 0s}
    button.mobile-link{background:0 0;border:none;width:100%;text-align:left;font-family:inherit;cursor:pointer}
    .mobile-user{color:#94a3b8;font-size:.85rem;padding:4px 0 8px;overflow-wrap:anywhere}
    .mobile-bell{display:flex;align-items:center;margin-left:auto;margin-right:4px;color:#fff}
    .mobile-hamburger{min-width:44px;min-height:44px}
    .mobile-menu-scroll{max-height:100%;-webkit-overflow-scrolling:touch}
    /* Titik pindah ke menu geser: 8 tautan + pemilih bahasa + lonceng + avatar butuh sekitar 1180px; di bawah itu menu desktop
       memadat/patah baris. Dulu 1024px (tablet landscape pas, tetapi jendela 1025-1180px berdesakan). */
    @media(min-width:1280px){
        .desktop-menu{display:flex}
        .mobile-hamburger,.mobile-bell{display:none}
        .mobile-menu-container, .mobile-menu-overlay {display: none !important;}
    }
    @media(max-width:1279px){
        .desktop-menu{display:none}
    }
`;
