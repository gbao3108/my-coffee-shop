export type Product = { id: string; name: string; description: string; category: string; price: number; available: boolean; image: string };
export const initialProducts: Product[] = [
  { id: "CF01", name: "Cà phê sữa đá", description: "Đậm đà vị cà phê Việt", category: "Cà phê", price: 35000, available: true, image: "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=700&q=80" },
  { id: "CF02", name: "Bạc xỉu", description: "Dịu ngọt, thơm hương sữa", category: "Cà phê", price: 39000, available: true, image: "https://images.unsplash.com/photo-1570968915860-54d5c301fa9f?auto=format&fit=crop&w=700&q=80" },
  { id: "CF03", name: "Cà phê đen đá", description: "Đậm vị, thơm nguyên bản", category: "Cà phê", price: 29000, available: true, image: "https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&w=700&q=80" },
  { id: "CF04", name: "Cappuccino", description: "Espresso cùng lớp bọt sữa mịn", category: "Cà phê", price: 49000, available: true, image: "https://images.unsplash.com/photo-1534778101976-62847782c213?auto=format&fit=crop&w=700&q=80" },
  { id: "TE01", name: "Trà đào cam sả", description: "Thanh mát cùng đào miếng", category: "Trà trái cây", price: 49000, available: true, image: "https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&w=700&q=80" },
  { id: "TE02", name: "Trà vải hoa hồng", description: "Hương hoa nhẹ, vị vải ngọt thanh", category: "Trà trái cây", price: 49000, available: false, image: "https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=700&q=80" },
  { id: "MA01", name: "Matcha latte", description: "Matcha Nhật và sữa tươi", category: "Đá xay & khác", price: 55000, available: true, image: "https://images.unsplash.com/photo-1515823064-d6e0c04616a7?auto=format&fit=crop&w=700&q=80" },
  { id: "BA01", name: "Bánh sừng bò", description: "Giòn nhẹ, thơm bơ", category: "Bánh ngọt", price: 39000, available: true, image: "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=700&q=80" },
  { id: "BA02", name: "Bánh tiramisu", description: "Mềm mịn, thoảng hương cà phê", category: "Bánh ngọt", price: 59000, available: false, image: "https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?auto=format&fit=crop&w=700&q=80" },
];
export const menuCategories = ["Cà phê", "Trà trái cây", "Đá xay & khác", "Bánh ngọt"];
