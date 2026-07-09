import { NextResponse } from "next/server";
import ee from "@google/earthengine";
import fs from "fs";
import path from "path";


// =======================================================
// Inisialisasi Google Earth Engine
// =======================================================

const initEarthEngine = () => {
  return new Promise((resolve, reject) => {
    try {
      const privateKey = JSON.parse(process.env.GEE_PRIVATE_KEY);

      ee.data.authenticateViaPrivateKey(
        privateKey,
        () => {
          ee.initialize(
            null,
            null,
            () => resolve(),
            () => resolve()
          );
        },
        (err) => reject(new Error("Auth gagal : " + err))
      );
    } catch (err) {
      reject(err);
    }
  });
};


// =======================================================
// API
// =======================================================

export async function GET() {

  try {

    await initEarthEngine();

    //----------------------------------------------------
    // Membaca metrics.json
    //----------------------------------------------------

    const metricPath = path.join(
      process.cwd(),
      "public",
      "model",
      "metrics.json"
    );

    const metrics = JSON.parse(
      fs.readFileSync(metricPath, "utf8")
    );


    //----------------------------------------------------
    // Asset Carbon
    //----------------------------------------------------

    const carbonImage = ee.Image(process.env.GEE_ASSET_ID);


    //----------------------------------------------------
    // Visualisasi
    //----------------------------------------------------

    const visParams = {
      min: 50,
      max: 140,
      palette: [
        "#ffffcc",
        "#c2e699",
        "#78c679",
        "#31a354",
        "#006837"
      ]
    };

    const carbonVis = carbonImage.visualize(visParams);


    //----------------------------------------------------
    // Wilayah Jabodetabek
    //----------------------------------------------------

    const gaulLevel1 = ee.FeatureCollection("FAO/GAUL/2015/level1");
    const gaulLevel2 = ee.FeatureCollection("FAO/GAUL/2015/level2");

    const jakarta = gaulLevel1.filter(
      ee.Filter.stringContains("ADM1_NAME", "Jakarta")
    );

    const bodetabekNames = [
      "Bogor",
      "Kota Bogor",
      "Depok",
      "Kota Depok",
      "Tangerang",
      "Kota Tangerang",
      "Kota Tangerang Selatan",
      "Bekasi",
      "Kota Bekasi"
    ];

    const bodetabek = gaulLevel2.filter(
      ee.Filter.inList("ADM2_NAME", bodetabekNames)
    );

    const studyArea = jakarta.merge(bodetabek);


    //----------------------------------------------------
    // Outline
    //----------------------------------------------------

    const outline = ee.Image()
      .byte()
      .paint({
        featureCollection: studyArea,
        color: 1,
        width: 1
      })
      .visualize({
        palette: ["#1e293b"]
      });


    //----------------------------------------------------
    // Gabungkan Layer
    //----------------------------------------------------

    const finalImage = carbonVis.blend(outline);


    //----------------------------------------------------
    // Tile URL
    //----------------------------------------------------

    const mapId = await new Promise((resolve, reject) => {

      finalImage.getMapId({}, (result, err) => {

        if (err) reject(err);

        else resolve(result);

      });

    });


    //----------------------------------------------------
    // Return
    //----------------------------------------------------

    return NextResponse.json({

      success: true,

      tileUrl: mapId.urlFormat,

      totalKarbon: metrics.totalKarbon,

      r2: metrics.r2,

      rmse: metrics.rmse,

      mae: metrics.mae

    });

  }

  catch (error) {

    console.error(error);

    return NextResponse.json({

      success: false,

      error: error.message

    });

  }

}