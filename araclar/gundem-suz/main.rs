//! Resmî Gazete fihristini süzüp JSON yazar: gundem-suz ayristir <dosya> --tarih <YYYY-AA-GG>
//! Ağ kurmaz, dosya yazmaz. Derleme: derle.sh (Mevzuat Radarı kaynağı gerekir).
use std::process::ExitCode;

use mevzuat_radari::{cikti, kaynak, model::Tarih, rg};

fn main() -> ExitCode {
    let a: Vec<String> = std::env::args().skip(1).collect();
    let [komut, dosya, secenek, gun] = a.as_slice() else {
        eprintln!("kullanım: gundem-suz ayristir <dosya> --tarih <YYYY-AA-GG>");
        return ExitCode::FAILURE;
    };
    if komut != "ayristir" || secenek != "--tarih" {
        eprintln!("bilinmeyen komut");
        return ExitCode::FAILURE;
    }
    let sonuc = Tarih::iso_metinden(gun).and_then(|t| {
        let baytlar = kaynak::oku(std::path::Path::new(dosya))?;
        cikti::bulten_json(&rg::bulten(&baytlar, Some(t), &rg::Ayarlar::default())?)
    });
    match sonuc {
        Ok(json) => {
            println!("{json}");
            ExitCode::SUCCESS
        }
        Err(hata) => {
            eprintln!("hata: {hata}");
            ExitCode::FAILURE
        }
    }
}
