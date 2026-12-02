# Güvenlik

## Anahtarlar
- Scrape.do, Wiro ve fal anahtarları yalnızca sunucudaki `.env.local` dosyasında durur (izin 600). Repoda, git geçmişinde ve tarayıcı kodunda anahtar yoktur.
- Anahtar değiştirmek için: sağlayıcının panelinde yeni anahtar oluşturun, eskisini iptal edin, sonra `scripts/set-keys.sh` ile girin ve sunucuyu yeniden başlatın.
- `SESSION_SECRET` ve `TEAM_BYPASS_TOKEN` da yalnızca `.env.local` içindedir; repoya yazılmaz.

## Kötüye kullanıma karşı önlemler
- **Kullanım limitleri:** tarayıcı başına 10 dakikada 3 kit (hesapla 10), IP başına 10 dakikada 6 kit, tüm site için saatte 20 kit; kanal videosu saatte 10; PDF IP başına 10 dakikada 20.
- **Giriş:** IP ve kullanıcı adı başına 10 dakikada 8 deneme; kayıt IP başına saatte 3. Şifreler scrypt ile tuzlanıp özetlenir; oturum çerezi HMAC imzalı, HttpOnly, SameSite=Lax, https üzerinde Secure.
- **Bağlantılar:** Taranan sayfalardan ve haberlerden gelen tüm linkler yalnızca http(s) ise gösterilir (`javascript:` vb. engellenir).
- **SSRF:** Sunucu yalnızca https görsel indirir; localhost, özel ağ ve bulut meta veri adresleri engellenir; 10 MB sınırı vardır.
- **Güvenlik başlıkları:** Content-Security-Policy, X-Frame-Options: DENY, nosniff, Referrer-Policy, Permissions-Policy.
- **Ağ:** Sunucu yalnızca 127.0.0.1 üzerinde dinler; dışarıya yalnızca Cloudflare tüneli ile açılır.
- **İstek boyutu:** API gövdeleri 10 KB ile sınırlı, link en fazla 2.000 karakter.

## Kişisel veri (KVKK)
- Yorumcu adı ve profili hiçbir yerde tutulmaz; ham örnek çıktılar kaydedilmeden önce temizlenir.
- Hesaplar e-posta olmadan, kullanıcı adı + şifre ile açılır. Hesaplar `.users/`, kitler `.kits/` klasöründe sunucuda saklanır ve repoya girmez.
- Favoriler ve son görüntülenenler yalnızca kullanıcının tarayıcısında tutulur.

## Güvenlik açığı bildirimi
Bir açık bulursanız lütfen herkese açık issue yerine proje sahibine GitHub üzerinden özel olarak bildirin.
