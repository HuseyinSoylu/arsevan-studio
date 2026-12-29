@echo off
setlocal DisableDelayedExpansion
rem Arsevan Studio komutları. Nasıl kullanılacağı AGENTS.md dosyasında yazıyor. Programı açmak için Arsevan-Studio dosyasına çift tıkla.
"%SystemRoot%\System32\chcp.com" 65001 >nul 2>nul
set "PROGRAM=%~dp0"
if exist "%~dp0program\studio.mjs" set "PROGRAM=%~dp0program\"
set "NODE=%PROGRAM%parcalar\node-24.24.0\node.exe"
if not exist "%NODE%" goto sistem
if not exist "%PROGRAM%parcalar\node-24.24.0\tamam" goto sistem
"%NODE%" "%PROGRAM%studio.mjs" %*
exit /b %errorlevel%
:sistem
rem Kişi çift tıkladı, Node.js daha iniyor: Arsevan-Studio.cmd kilit dosyasını açık tutar. Komut bitmesini bekler.
set "TUR=0"
:hazirlaniyor
if not exist "%PROGRAM%parcalar\kilit" goto kurulu
2>nul (9>>"%PROGRAM%parcalar\kilit" (call )) && goto indi
if "%TUR%"=="0" echo Program hazırlanıyor, dosyaları iniyor. Bitmesini bekliyorum, komut sonra kendiliğinden çalışacak.
set /a TUR+=1
if %TUR% GEQ 270 goto uzun
"%SystemRoot%\System32\ping.exe" -n 3 127.0.0.1 >nul
goto hazirlaniyor
:indi
if "%TUR%"=="0" goto kurulu
rem Siyah pencere kalan dosyaya geçsin; studio.mjs onu bekler.
"%SystemRoot%\System32\ping.exe" -n 3 127.0.0.1 >nul
if not exist "%PROGRAM%parcalar\node-24.24.0\tamam" goto yok
"%NODE%" "%PROGRAM%studio.mjs" %*
exit /b %errorlevel%
:kurulu
rem Kaynak koddan çalışan geliştirici için: bilgisayardaki Node.js 22.18 veya yenisi de olur.
node -e "const [a,b]=process.versions.node.split('.');process.exit(a>22||(a==22&&b>17)?0:1)" >nul 2>nul
if errorlevel 1 goto yok
node "%PROGRAM%studio.mjs" %*
exit /b %errorlevel%
:uzun
echo OLMADI: Program hâlâ hazırlanıyor. Siyah pencere açık kalsın. Aynı komutu yeniden çalıştır. 1>&2
exit /b 1
:yok
echo OLMADI: Program bu klasörde daha hiç açılmamış. Kişiye söyle: "Bu klasördeki Arsevan-Studio dosyasına çift tıkla. Siyah bir pencere açılır, onu kapatma. Program tarayıcında açılınca bana 'açtım' yaz." Cevabını bekle, sonra komutu yeniden çalıştır. 1>&2
exit /b 1
