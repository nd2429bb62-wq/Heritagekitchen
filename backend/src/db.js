import mongoose from "mongoose";

const menuItemSchema = new mongoose.Schema({
  dishId: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  description: String,
  category: { type: String, required: true },
  priceNgN: { type: Number, required: true, min: 0 },
  imageUrl: String,
  available: { type: Boolean, default: true }
}, { timestamps: true });

const orderSchema = new mongoose.Schema({
  customerName: { type: String, required: true },
  phone: { type: String, required: true },
  email: String,
  items: [{
    dishId: String,
    name: String,
    quantity: Number,
    unitPriceNgN: Number
  }],
  totalNgN: { type: Number, required: true },
  status: { type: String, default: "pending" }
}, { timestamps: true });

const reservationSchema = new mongoose.Schema({
  customerName: { type: String, required: true },
  email: { type: String, required: true },
  date: { type: String, required: true },
  time: { type: String, required: true },
  guests: { type: Number, required: true, min: 1 },
  notes: String,
  status: { type: String, default: "pending" }
}, { timestamps: true });

export const MenuItem = mongoose.models.MenuItem || mongoose.model("MenuItem", menuItemSchema);
export const Order = mongoose.models.Order || mongoose.model("Order", orderSchema);
export const Reservation = mongoose.models.Reservation || mongoose.model("Reservation", reservationSchema);

const dishes = [
  ["jollof-rice-chicken", "Jollof rice & chicken", "rice", 8500, "Nigerian_Jollof_Rice_with_chicken_31f610fa.jpg"],
  ["egusi-pounded-yam", "Egusi & pounded yam", "soups", 9500, "Nigerian_Egusi_soup_and_pounded_a19e792b.jpg"],
  ["suya-vegetables", "Suya with vegetables", "grill", 8000, "Nigerian_Suya_with_vegetables_d2c9e621.jpg"],
  ["efo-riro-eba", "Efo riro & eba", "soups", 8500, "Nigerian_Efo_Riro_with_eba_e9eefd95.jpg"],
  ["afang-soup-eba", "Afang soup & eba", "soups", 10000, "Afang_soup_with_eba_c26e89a7.jpg"],
  ["akara-pap", "Akara & pap", "grill", 4500, "Akara_with_pap_served_0b9a83c0.jpg"],
  ["banga-soup", "Banga soup", "soups", 8500, "Nigerian_Banga_Soup_served_with_c51def5b.jpg"],
  ["bitterleaf-soup-fufu", "Bitterleaf soup & fufu", "soups", 9000, "Nigerian_bitterleaf_soup_with_fufu_d2307da2.jpg"],
  ["catfish-pepper-soup", "Catfish pepper soup", "soups", 14000, "Nigerian_catfish_pepper_soup_served_6e4e1c49.jpg"],
  ["coconut-rice-chicken", "Coconut rice & chicken", "rice", 9500, "Nigerian_coconut_rice_with_chicken_5291d7aa.jpg"],
  ["edikang-ikong-fufu", "Edikang Ikong & fufu", "soups", 10500, "Edikang_Ikong_with_fufu_served_739ec293.jpg"],
  ["fried-rice-chicken", "Fried rice & chicken", "rice", 9000, "Nigerian_fried_rice_with_chicken_28b8b4c8.jpg"],
  ["goat-meat-stew", "Goat meat stew", "grill", 11500, "Nigerian_goat_meat_stew_served_16f633da.jpg"],
  ["groundnut-soup-yam", "Groundnut soup & yam", "soups", 9000, "Nigerian_Groundnut_Soup_with_yam_cedb6de6.jpg"],
  ["grilled-tilapia-pepper", "Grilled tilapia & pepper sauce", "grill", 16000, "Grilled_tilapia_with_pepper_sauce_86dd52f8.jpg"],
  ["moi-moi", "Moi moi", "grill", 3500, "Nigerian_Moi_Moi_in_dish_b4831180.jpg"],
  ["native-rice-seafood", "Native rice & seafood", "rice", 13500, "Nigerian_Native_Rice_with_seafood_4b95ddf7.jpg"],
  ["ofada-rice-sauce", "Ofada rice & sauce", "rice", 10000, "Nigerian_Ofada_Rice_with_sauce_5efeac64.jpg"],
  ["ogbono-pounded-yam", "Ogbono soup & pounded yam", "soups", 9000, "Nigerian_Ogbono_Soup_with_pounde…_02da3802.jpg"],
  ["okra-soup-eba", "Okra soup & eba", "soups", 8000, "Nigerian_Okra_Soup_with_Eba_3cc5ba30.jpg"],
  ["pepper-soup-goat", "Pepper soup & goat meat", "soups", 13000, "Nigerian_Pepper_Soup_with_goat_774f5749.jpg"],
  ["oha-soup-pounded-yam", "Oha soup & pounded yam", "soups", 9500, "Oha_soup_with_pounded_yam_dc844c90.jpg"],
  ["grilled-goat-meat", "Spicy grilled goat meat", "grill", 13500, "Spicy_grilled_goat_meat_served_677b1c50.jpg"],
  ["white-rice-tomato-stew", "White rice & tomato stew", "rice", 6500, "White_rice_with_tomato_stew_d97ff582.jpg"]
];

export async function connectDatabase(uri) {
  if (!uri) throw new Error("MONGODB_URI is required");
  await mongoose.connect(uri);
  if (await MenuItem.countDocuments() === 0) {
    await MenuItem.insertMany(dishes.map(([dishId, name, category, priceNgN, image]) => ({
      dishId, name, category, priceNgN, imageUrl: `/Assets/${image}`
    })));
  }
}
