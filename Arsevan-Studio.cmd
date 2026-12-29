@echo off
setlocal DisableDelayedExpansion
rem Arsevan Studio'yu açar. Windows'un kendi curl ve tar programlarını kullanır, sisteme bir şey kurmaz.
rem İlk seferde Node.js'i bu klasördeki "parcalar" klasörüne indirir. Kalan işi baslat.mjs yapar.
rem Sürüm ve özet acilis\indir.mjs dosyasındaki NODE satırıyla aynı olmalıdır.
set "SURUM=24.24.0"
set "OZET=97cde0e6f2bfc44422cdb37ea507ca06f257b8bd70852ee532d44684e46561fc"
set "SYS=%SystemRoot%\System32"
if defined PROCESSOR_ARCHITEW6432 set "SYS=%SystemRoot%\Sysnative"
"%SYS%\chcp.com" 65001 >nul 2>nul
title Arsevan Studio
pushd "%~dp0" 2>nul
if exist "program\baslat.mjs" cd program
if not exist "baslat.mjs" goto zip
if not exist "acilis\indir.mjs" goto zip
if /i "%PROCESSOR_ARCHITECTURE%"=="x86" if not defined PROCESSOR_ARCHITEW6432 goto eski
if not exist "%SYS%\curl.exe" goto eski
if not exist "%SYS%\tar.exe" goto eski

set "RAPOR=%~dp0SORUN-RAPORU.txt"
set "GUNLUK=parcalar\gunluk.log"
set "KLASOR=parcalar\node-%SURUM%"
set "NODE=%KLASOR%\node.exe"
set "INEN=parcalar\indirme\node-%SURUM%.zip"
if "%ARSEVAN_SISTEM%"=="1" set "NODE=node"
if not exist "parcalar\indirme\" md "parcalar\indirme" 2>nul
set "DENEME=parcalar\yazma-%RANDOM%.tmp"
2>nul (>"%DENEME%" echo x)
if not exist "%DENEME%" goto yazma
del "%DENEME%" >nul 2>nul

rem Node.js hazırsa kalan iş ve ikinci pencere denetimi baslat.mjs dosyasındadır.
set "HATA="
set "BENDE="
set "ARSEVAN_ILK="
if "%ARSEVAN_SISTEM%"=="1" goto ac
if exist "%NODE%" if exist "%KLASOR%\tamam" goto ac
rem Kilit dosyası yalnız Node.js inerken açık durur. İkinci pencere onu açamaz ve çıkar.
rem Kilit açıkken baslat.mjs başlatma: açılan tarayıcı kilidi devralır ve program bir daha açılmaz.
8>&2 2>nul 9>"parcalar\kilit" call :kilitli
if not defined BENDE goto mesgul
if defined HATA call :rapor
if defined HATA goto %HATA%
:ac
"%NODE%" baslat.mjs
set "SONUC=%errorlevel%"
if "%SONUC%"=="0" goto son
rem 43: baslat.mjs açıklamayı kendisi yazdı, pencere açık kalsın.
if "%SONUC%"=="43" goto bekle
goto genel

:kilitli
set "BENDE=1"
if exist "%NODE%" if exist "%KLASOR%\tamam" exit /b
:hazirla
set "KEZ=0"
set "KOPTU="
if not exist "%INEN%" goto indir
set "KOPTU=1"
call :ozet
if not errorlevel 1 goto cikar
:indir
set /a KEZ+=1
rem Metin bir kez yazılır, sonrası yalnız ilerlemedir. baslat.mjs de ARSEVAN_ILK doluysa onu yeniden yazmaz.
if defined ARSEVAN_ILK goto ilerle
set "ARSEVAN_ILK=1"
call :baslik
if exist "vite.config.ts" call :kaynak
echo   İlk açılışta gereken dosyalar iniyor, yaklaşık 160 MB. Sonraki açılışlarda inmez.
echo   Bu pencereyi kapatma, istersen küçült. Bitince program tarayıcında açılır.
:ilerle
echo.
if defined KOPTU echo   İndirme kaldığı yerden devam ediyor.
echo   Dosya 1 / 2
"%SYS%\curl.exe" -q -# -f -L --ssl-no-revoke --connect-timeout 20 --speed-limit 500 --speed-time 30 -C - -o "%INEN%" "https://nodejs.org/dist/v%SURUM%/node-v%SURUM%-win-x64.zip" 2>&8
set "KOD=%errorlevel%"
>>"%GUNLUK%" echo [%DATE% %TIME%] Node.js indirme: curl %KOD%, deneme %KEZ%
if "%KOD%"=="23" set "HATA=disk"
if defined HATA exit /b
call :ozet
if not errorlevel 1 goto cikar
rem 0: indi ama özeti tutmadı, bozuk. 22 ve 33: sunucu kaldığı yerden vermedi. Üçünde de baştan iner.
if "%KOD%"=="0" del "%INEN%" >nul 2>nul
if "%KOD%"=="22" del "%INEN%" >nul 2>nul
if "%KOD%"=="33" del "%INEN%" >nul 2>nul
set "HATA=internet"
if "%KOD%"=="0" set "HATA=bozuk"
if "%KOD%"=="0" if %KEZ% GEQ 2 exit /b
if %KEZ% GEQ 4 exit /b
set "HATA="
set "KOPTU="
if exist "%INEN%" set "KOPTU=1"
goto indir
:cikar
if not exist "%KLASOR%\" md "%KLASOR%" 2>nul
"%SYS%\tar.exe" -xf "%INEN%" -C "%KLASOR%" --strip-components=1 "node-v%SURUM%-win-x64/node.exe" "node-v%SURUM%-win-x64/LICENSE" 2>>"%GUNLUK%"
if errorlevel 1 set "HATA=acilmadi"
if defined HATA exit /b
>"%KLASOR%\tamam" echo %SURUM%
exit /b

:ozet
"%SYS%\certutil.exe" -hashfile "%INEN%" SHA256 2>nul | "%SYS%\findstr.exe" /i /c:"%OZET%" >nul
exit /b

rem Node.js henüz yokken kısa rapor. Klasör yolu ve kullanıcı adı yazılmaz.
:rapor
2>nul (>"%RAPOR%" echo ARSEVAN STUDIO SORUN RAPORU) || exit /b
>>"%RAPOR%" echo Bu dosyada sesin, resimlerin, yazdıkların, adın ve dosyalarının yeri yazmaz. Program bu dosyayı kimseye göndermez. Yardım istiyorsan sen gönderirsin.
>>"%RAPOR%" echo Tarih: %DATE% %TIME%
>>"%RAPOR%" echo Durum: ilk hazırlık bitmedi, neden %HATA%
>>"%RAPOR%" ver
>>"%RAPOR%" echo Çekirdek: %NUMBER_OF_PROCESSORS%, %PROCESSOR_IDENTIFIER%
2>nul >>"%RAPOR%" "%SYS%\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -Command "$s = Get-CimInstance Win32_ComputerSystem; $d = Get-PSDrive (Get-Location).Drive.Name; 'Bellek: {0:N1} GB' -f ($s.TotalPhysicalMemory / 1GB); 'Kalan disk: {0:N1} GB' -f ($d.Free / 1GB)"
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" >>"%RAPOR%" echo Tarayıcı: Chrome var
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" >>"%RAPOR%" echo Tarayıcı: Edge var
rem Günlükten satır alınmaz: hata metninde kullanıcı adı veya klasör yolu geçebilir.
if defined KOD >>"%RAPOR%" echo Node.js indirme: curl %KOD%, deneme %KEZ%
exit /b 0

:mesgul
call :baslik
echo   Arsevan Studio'yu zaten açtın, öbür siyah pencerede hazırlanıyor.
echo   Bu pencereyi kapat, öbürünün bitmesini bekle.
goto bekle

:zip
call :baslik
echo   Program ZIP'in içinden açılmaz.
echo   İndirdiğin ZIP dosyasına sağ tıkla, sonra "Tümünü ayıkla"yı seç.
echo   Sonra açılan klasördeki Arsevan-Studio dosyasına çift tıkla.
goto bekle

:yazma
call :baslik
echo   Program bu klasöre dosya kaydedemiyor.
echo   Klasörün içindekileri C:\ArsevanStudio klasörüne taşı, sonra oradaki Arsevan-Studio dosyasına çift tıkla.
goto bekle

:disk
call :baslik
echo   Bilgisayarında yeterli boş yer yok.
echo   En az 1 GB yer aç, sonra Arsevan-Studio dosyasına yeniden çift tıkla.
goto raporlu

:acilmadi
call :baslik
echo   İnen dosya açılamadı.
echo   En az 1 GB boş yerin var mı, virüs programın uyarı verdi mi, bak.
echo   Sonra Arsevan-Studio dosyasına yeniden çift tıkla.
goto raporlu

:internet
call :baslik
echo   Dosya inemedi, internete bağlanılamıyor.
echo   Bağlantını kontrol et, sonra Arsevan-Studio dosyasına yeniden çift tıkla.
echo   İndirme kaldığı yerden devam eder.
goto raporlu

:bozuk
call :baslik
echo   İnen dosya bozuk çıktı.
echo   Başka bir internet bağlantısı dene, örneğin telefonununkini.
echo   Bağlanınca Arsevan-Studio dosyasına yeniden çift tıkla.
goto raporlu

:eski
call :baslik
echo   Arsevan Studio bu Windows sürümünde çalışmaz.
echo   64 bit Windows 10 veya 11 gerekir.
goto bekle

:genel
>>"%GUNLUK%" echo [%DATE% %TIME%] Beklenmeyen kapanış: %SONUC%
set "HATA=kapanma-%SONUC%"
"%NODE%" acilis\rapor.mjs --yaz >nul 2>nul
if errorlevel 1 call :rapor
call :baslik
echo   Arsevan Studio kendiliğinden kapandı. Yaptıkların silinmedi.
echo   Yeniden açmak için Arsevan-Studio dosyasına çift tıkla.
goto raporlu

:baslik
cls
echo.
echo   ARSEVAN STUDIO
echo.
exit /b

rem Kaynak kodu indiren kişi: program buradan da açılır ama hazır ZIP daha çabuktur.
:kaynak
echo   Bu klasörde programın kaynak kodu var. Hazır program daha çabuk açılır, buradan indir:
echo   https://github.com/benarsevan/arsevan-studio/releases/latest/download/Arsevan-Studio.zip
echo   Bununla devam edersen de açılır, ilk hazırlık birkaç dakika sürer.
echo.
exit /b

:raporlu
echo.
if exist "%RAPOR%" echo   Sorun sürerse https://github.com/benarsevan/arsevan-studio/issues adresine yaz, bu klasördeki SORUN-RAPORU.txt dosyasını da ekle. GitHub hesabı gerekir, yazdığını herkes görür.
:bekle
echo.
echo   Bu pencereyi kapatmak için bir tuşa bas.
pause >nul
popd
exit /b 1

:son
popd
exit /b 0
