@echo off
chcp 65001 >nul
set "D=%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$d=$env:D; $s=(New-Object -ComObject WScript.Shell).CreateShortcut([Environment]::GetFolderPath('Desktop')+'\Ghi toa Chi Thanh.lnk'); $s.TargetPath=$d+'Mo-Ghi-Toa (Windows).bat'; $s.WorkingDirectory=$d; $s.WindowStyle=7; $s.IconLocation=$env:SystemRoot+'\System32\imageres.dll,109'; $s.Save()"
echo.
echo Da tao bieu tuong "Ghi toa Chi Thanh" ngoai man hinh Desktop.
echo Luu y: KHONG xoa hoac di chuyen thu muc nay sau khi tao bieu tuong.
pause