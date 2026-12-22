#!/bin/sh
# Rebuild account/firebase-12.0.0.js: the backup copy of Google's Firebase code, used when a student's connection can't reach www.gstatic.com.
# Keep the version the same as in fbFiles() (sight/sight.html and account/header.js). Needs npm.   sh tools/build_firebase.sh
set -e
V=12.0.0; ROOT=$(cd "$(dirname "$0")/.." && pwd); T=$(mktemp -d); cd "$T"
npm init -y >/dev/null; npm i "firebase@$V" esbuild >/dev/null 2>&1
cat > in.js <<'J'
export { initializeApp, getApps } from "firebase/app";
export { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, updateProfile, applyActionCode, verifyPasswordResetCode, confirmPasswordReset, signOut, deleteUser } from "firebase/auth";
export { getFirestore, doc, getDoc, setDoc, updateDoc, deleteDoc, getDocs, collection, query, where, serverTimestamp, increment, deleteField, writeBatch, runTransaction, orderBy, limit } from "firebase/firestore";
export { getStorage, ref, getDownloadURL } from "firebase/storage";
J
npx esbuild in.js --bundle --format=esm --minify --target=es2020 --legal-comments=none --outfile=out.js
{ echo "/* Google Firebase JS SDK $V (Apache-2.0, https://github.com/firebase/firebase-js-sdk): app, auth, firestore and storage in one file. The backup copy the account pages use when www.gstatic.com can't be reached. Made by tools/build_firebase.sh */"; cat out.js; } > "$ROOT/account/firebase-$V.js"
