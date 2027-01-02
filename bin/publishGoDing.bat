@echo off
echo.
@REM *** Provide web files to the goding project by copy. ***
@REM 
@REM Create the distribution files using `npm run build:css` and `npm run pack:goding`

echo *** Publishing to GoDing project.

set rcflags=/XO /FFT /NJH /NS /NC /NFL /NDL /NJS

REM Update goding 
REM ========================================
echo.
set tar=%USERPROFILE%\Projects\goding
echo updating files in %tar% ...

robocopy dist-goding %tar%\web /S /PURGE %rcflags% /XF list.txt

REM ========================================

echo done.

:end
