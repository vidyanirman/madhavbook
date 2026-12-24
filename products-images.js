/* Madhav Book Depo — centralized product image map
   Supported values: GitHub paths such as "images/products/item.webp"
   or direct HTTPS image URLs. Use the exact product name as the key.
*/
window.MADHAV_PRODUCT_IMAGE_MAP = {
  "Linc Pentonic Ball Pen": "https://down-vn.img.susercontent.com/file/vn-11134201-23030-8swqsl4ydbov36",
  "Pentonic G-RT Retractable Gel Pen": "https://topperskit.com/cdn/shop/files/347.jpg?v=1711713157&width=823",
  "Pentonic B-RT Ball Pen": "https://static-01.daraz.com.np/p/59c271f9aa5e64397d50a145d1b92303.jpg",
  "Pentonic CLR Transparent Ball Pen": "https://buypenandpaper.com/cdn/shop/files/ChatGPT_Image_Jun_5_2026_11_47_32_AM.png?v=1780640276",
  "Cello Butterflow Simply Gel Pen": "https://web.truewholesale.in/storage/product-images/17319122400.jpg",
  "Reynolds Racer Gel Pen": "https://instamart-media-assets.swiggy.com/swiggy/image/upload/fl_lossy%2Cf_auto%2Cq_auto/NI_CATALOG/IMAGES/CIW/2026/4/6/5cf0caf7-31a2-4f1d-9fdc-7210e3be07c8_835698.jpg",
  "Flair Glass Gel Pen": "https://gifthubmart.com/cdn/shop/files/61FsSXgcTeL._SL1500.jpg?v=1718966135&width=1946",
  "Hauser XO Ball Pen": "https://cdn.quicksell.co/-OPUG_3Bqu_8BZ310_PN/products/-OTqdOq7lWJqY4g4qw_1.jpg",
  "Elkos Fun GL Direct Fill Pen": "https://www.elkospens.com/image/product/Fun-GL-pen-all-thumbnailsl2.jpg",
  "Classmate Octane Neon Gel Pen": "https://topperskit.com/cdn/shop/files/191_570472f5-2a13-45fd-89ce-b26c431a4b0e.jpg?v=1706021070"
};
window.applyMadhavProductImages = function (items) {
  if (!Array.isArray(items)) return items;
  items.forEach(function (product) {
    if (!product || !product.name) return;
    var mappedImage = window.MADHAV_PRODUCT_IMAGE_MAP[product.name];
    if (typeof mappedImage === "string" && mappedImage.trim()) product.image = mappedImage.trim();
  });
  return items;
};
