@REM @echo off
echo.
echo *** HomeDing Update of API documentation files. ***
echo *** This utility copies some files to the HomeDing WebFiles to share API data and visualization. ***

echo.
echo *** Copy to homeding-docu...
set src=%USERPROFILE%\Projects\WebFiles
set tar=%USERPROFILE%\Projects\homeding-docu

copy %src%\elements.json %tar%
copy %src%\element.svg %tar%
copy %src%\elementsvg.js %tar%
copy %src%\microsvg.js %tar%

copy %src%\icons.svg %tar%
copy %src%\css\*.scss %tar%\css
copy %src%\iotstyle.css %tar%


echo.
echo *** Copy to blog...
set tar=%USERPROFILE%\Projects\blog\src
copy %src%\css\*.scss %tar%\css
copy %src%\docstyle.css %tar%

echo.
echo *** Copy to sfc...
set tar=sfc
copy *.css %tar%

:end