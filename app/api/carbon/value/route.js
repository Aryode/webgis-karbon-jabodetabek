import { NextResponse } from 'next/server';
import ee from '@google/earthengine';

// Fungsi Inisialisasi GEE yang kebal bentrok (Safe Init)
const initEarthEngine = () => {
  return new Promise((resolve, reject) => {
    try {
      const privateKey = JSON.parse(process.env.GEE_PRIVATE_KEY);
      ee.data.authenticateViaPrivateKey(
        privateKey,
        () => { 
          ee.initialize(null, null, 
            () => resolve(), 
            // KUNCI PERBAIKAN: Jika server mengeluh GEE sudah aktif, 
            // kita abaikan error-nya dan paksa resolve() agar tetap jalan.
            (err) => resolve() 
          ); 
        },
        (err) => reject(new Error('Auth Gagal: ' + err))
      );
    } catch (error) {
      reject(error);
    }
  });
};

export async function GET(request) {
  try {
    // 1. Ambil koordinat Lat & Lng dari URL yang dikirim Front-end
    const { searchParams } = new URL(request.url);
    const lat = parseFloat(searchParams.get('lat'));
    const lng = parseFloat(searchParams.get('lng'));

    if (isNaN(lat) || isNaN(lng)) {
      return NextResponse.json({ success: false, error: "Koordinat tidak valid" }, { status: 400 });
    }

    // 2. Hubungkan ke Google Earth Engine
    await initEarthEngine();

    // 3. Panggil Aset Gambar Karbon Anda
    const carbonImage = ee.Image(process.env.GEE_ASSET_ID);

    // 4. Buat titik geometri (Ingat: GEE menggunakan format [Longitude, Latitude])
    const point = ee.Geometry.Point([lng, lat]);

    // 5. Ekstrak nilai piksel pada titik tersebut (menggunakan reduceRegion)
    const pixelValue = await new Promise((resolve, reject) => {
      carbonImage.reduceRegion({
        reducer: ee.Reducer.first(),
        geometry: point,
        scale: 100 // Skala resolusi aset Anda (100 meter)
      }).evaluate((result, err) => {
        if (err) reject(err);
        else resolve(result);
      });
    });

    // 6. Ambil angkanya (karena outputnya berupa objek { nama_band: nilai })
    // Jika titik diklik di luar batas peta (laut/luar kota), nilainya akan null
    const carbonVal = pixelValue ? Object.values(pixelValue)[0] : null;

    return NextResponse.json({ 
      success: true, 
      value: carbonVal 
    });

  } catch (error) {
    console.error("API Value Error:", error.message);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}