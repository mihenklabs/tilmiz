# Tilmiz: Play'e yüklenecek imzalı .aab üretir.
# Şifre yalnızca bu pencerede sorulur, hiçbir dosyaya yazılmaz.
# Kullanım (PowerShell):  powershell -ExecutionPolicy Bypass -File tools\android\release.ps1
#   İlk kez çalıştırıldığında imza anahtarı yoksa oluşturur (keytool şifreyi kendisi sorar).
param(
  [string]$Keystore = "D:\Tilmiz\tilmiz-imza\tilmiz-upload.keystore",
  [string]$Alias = "tilmiz",
  [string]$Project = "D:\Tilmiz\Android\tilmiz-twa"
)
$ErrorActionPreference = "Stop"
$env:JAVA_HOME = "D:\Tilmiz\Android\jdk-17.0.21.1+2"
$env:GRADLE_USER_HOME = "D:\Tilmiz\Android\gradle-home"
$keytool = Join-Path $env:JAVA_HOME "bin\keytool.exe"
$repo = Split-Path (Split-Path $PSScriptRoot)

if (-not (Test-Path $Keystore)) {
  Write-Host "İmza anahtarı yok; şimdi oluşturulacak: $Keystore" -ForegroundColor Yellow
  Write-Host "Ad-soyad sorusuna 'Mihenk Labs' yazabilirsin. Şifreyi parola yöneticine kaydet; anahtar dosyasını yedekle (kaybolursa güncelleme yüklemek zorlaşır)."
  New-Item -ItemType Directory -Force (Split-Path $Keystore) | Out-Null
  & $keytool -genkeypair -v -keystore $Keystore -alias $Alias -keyalg RSA -keysize 2048 -validity 10000
  if ($LASTEXITCODE -ne 0) { throw "keytool başarısız" }
}

$sec = Read-Host "İmza anahtarı şifresi" -AsSecureString
$bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec)
try {
  $env:TILMIZ_KS_PASS = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)
  $env:TILMIZ_KEYSTORE = $Keystore
  $env:TILMIZ_KEY_ALIAS = $Alias

  Write-Host "`nYükleme anahtarının SHA-256 parmak izi (app.config.json > fingerprints içine 'upload' olarak eklenir):" -ForegroundColor Cyan
  & $keytool -list -v -keystore $Keystore -alias $Alias -storepass:env TILMIZ_KS_PASS | Select-String "SHA256:"

  node (Join-Path $repo "tools\android\integrate.mjs") $Project
  Push-Location $Project
  try { & .\gradlew.bat --no-daemon bundleRelease assembleRelease; if ($LASTEXITCODE -ne 0) { throw "gradle başarısız" } }
  finally { Pop-Location }
}
finally {
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
  Remove-Item Env:TILMIZ_KS_PASS, Env:TILMIZ_KEYSTORE, Env:TILMIZ_KEY_ALIAS -ErrorAction SilentlyContinue
}

$out = Join-Path $repo "dist\twa"
New-Item -ItemType Directory -Force $out | Out-Null
Copy-Item "$Project\app\build\outputs\bundle\release\app-release.aab" "$out\tilmiz.aab" -Force
Copy-Item "$Project\app\build\outputs\apk\release\app-release.apk" "$out\tilmiz.apk" -Force
# İmza doğrulaması: imzasız ya da yanlış anahtarla imzalanmış paket Play'e yüklenmesin
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [IO.Compression.ZipFile]::OpenRead("$out\tilmiz.aab")
$signed = @($zip.Entries | Where-Object { $_.FullName -match '^META-INF/.+\.(RSA|DSA|EC)$' }).Count -gt 0
$zip.Dispose()
if (-not $signed) { throw "tilmiz.aab İMZASIZ (META-INF'te imza yok): TILMIZ_KEYSTORE/şifre ortam değişkenleri gradle'a ulaşmadı" }
& (Join-Path $env:JAVA_HOME "bin\jarsigner.exe") -verify "$out\tilmiz.aab" | Out-Null
if ($LASTEXITCODE -ne 0) { throw "tilmiz.aab imzası doğrulanamadı (jarsigner -verify)" }
# İmzalayan sertifika yükleme anahtarı mı (app.config.json > fingerprints içindeki "upload" kaydı)
$cfg = Get-Content (Join-Path $repo "app.config.json") -Raw -Encoding UTF8 | ConvertFrom-Json
$upload = ($cfg.fingerprints | Where-Object { $_.name -like "upload*" } | Select-Object -First 1).sha256
$cert = & $keytool -printcert -jarfile "$out\tilmiz.aab" | Select-String "SHA256:" | Select-Object -First 1
$got = ($cert -replace '.*SHA256:\s*', '').Trim()
if ($upload -and $got -ne $upload) { throw "tilmiz.aab beklenmeyen anahtarla imzalı: $got (beklenen yükleme anahtarı $upload)" }
$apksigner = Get-ChildItem "D:\Tilmiz\Android\sdk\build-tools\*\apksigner.bat" | Sort-Object FullName | Select-Object -Last 1
if ($apksigner) { & $apksigner.FullName verify "$out\tilmiz.apk"; if ($LASTEXITCODE -ne 0) { throw "tilmiz.apk imzası doğrulanamadı (apksigner)" } }
Write-Host "İmza doğrulandı: $got" -ForegroundColor Green

Write-Host "`nHazır: $out\tilmiz.aab (Play'e yüklenecek) ve tilmiz.apk (telefonda denemek için)" -ForegroundColor Green
