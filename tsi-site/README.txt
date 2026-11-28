موقع الحلول التقنية للصناعة — نسخة ثابتة (Static)

الصفحات:
  index.html      الصفحة الرئيسية
  category.html   المصائد والحلول
  product.html    صفحة المنتج (ڤايتال أوفي)
  advisor.html    اختر المصيدة المناسبة
  systems.html    الأنظمة
  parts.html      المستهلكات وقطع الغيار
  support.html    الدعم والإرشادات
  assets/img      الصور والفيديو
  assets/js       كود تشغيل الصفحات

الرفع على Netlify (أسرع طريقة):
  1. افتح https://app.netlify.com/drop
  2. اسحب فولدر tsi-site كله وسيبه.
  3. هيطلع لك لينك جاهز، وتقدر تربطه بدومين الشركة من Domain settings.

الرفع على VPS (Nginx):
  1. ارفع محتوى الفولدر إلى مثلاً /var/www/tsi-site
  2. أضف server block:
       server {
         listen 80;
         server_name demo.elhelol.com;
         root /var/www/tsi-site;
         index index.html;
         location / { try_files $uri $uri/ =404; }
       }
  3. nginx -t && systemctl reload nginx  ثم فعّل HTTPS بـ certbot.

ملاحظات:
  - كل أزرار الطلب بتفتح واتساب على الرقم +201066667773.
  - الخطوط بتتحمل من Google Fonts.
