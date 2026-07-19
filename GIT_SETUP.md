# 📦 Git Repository Setup Guide

## ✅ Git Repository Successfully Initialized!

Aapka project ab Git repository ke taur pe ready hai. Ab aap ise GitHub pe push kar sakte hain.

---

## 🚀 GitHub Pe Upload Karne Ke Steps

### Step 1: GitHub Pe Naya Repository Banayein

1. Browser mein **https://github.com** kholen
2. Sign in karein
3. Top-right corner mein **"+"** click karein → **"New repository"**
4. Repository details bharen:
   - **Repository name:** `insta-clone`
   - **Description:** "Full-stack social media platform with 20+ advanced features"
   - **Visibility:** Public ya Private (aapki choice)
   - ❌ **Initialize repository with README** ko **UNCHECK** rakhein
5. **"Create repository"** click karein

### Step 2: Local Repository Ko GitHub Se Connect Karein

GitHub pe repository create hone ke baad, aapko ek page dikhega commands ke saath. Ya neeche diye commands use karein:

```bash
# Terminal mein project folder mein jayen
cd ~/insta-clone

# GitHub repository ko remote add karein
# (YOUR_USERNAME ko apne GitHub username se replace karein)
git remote add origin https://github.com/YOUR_USERNAME/insta-clone.git

# Verify karein
git remote -v
```

**Output aisa dikhna chahiye:**
```
origin  https://github.com/YOUR_USERNAME/insta-clone.git (fetch)
origin  https://github.com/YOUR_USERNAME/insta-clone.git (push)
```

### Step 3: Code Push Karein GitHub Pe

```bash
# Main branch ko push karein
git push -u origin main
```

**Pehli baar GitHub credentials maangega:**
- Username: Aapka GitHub username
- Password: **Personal Access Token** (password nahi!)

---

## 🔑 Personal Access Token Banana (Agar zaroori ho)

Agar password maange aur work na kare, to Personal Access Token banana hoga:

1. GitHub → **Settings** (top-right profile icon)
2. Scroll down → **Developer settings** (left sidebar bottom)
3. **Personal access tokens** → **Tokens (classic)**
4. **Generate new token** → **Generate new token (classic)**
5. Token settings:
   - **Note:** "Insta Clone Development"
   - **Expiration:** 90 days (ya aapki choice)
   - **Select scopes:**
     - ✅ `repo` (all)
     - ✅ `workflow`
6. **Generate token** button click karein
7. **Token ko copy karein** (sirf ek baar dikhega!)
8. Terminal mein password jagah **token paste karein**

---

## ✅ Verification - Check Karein GitHub Pe

1. Browser mein apni repository kholen:
   ```
   https://github.com/YOUR_USERNAME/insta-clone
   ```

2. Ye sab dikhna chahiye:
   - ✅ All files and folders
   - ✅ README.md with full documentation
   - ✅ apps/backend folder
   - ✅ apps/mobile folder
   - ✅ prisma/schema.prisma
   - ✅ docker-compose.yml
   - ✅ .github workflows

---

## 📝 Daily Git Workflow (Future Changes Ke Liye)

### Nayi changes ke liye:

```bash
# Current status dekhein
git status

# Sab changes add karein
git add .

# Commit karein with message
git commit -m "feat: add new feature"

# GitHub pe push karein
git push origin main
```

### Commit message conventions:
```bash
git commit -m "feat: add scheduled messaging"     # Naya feature
git commit -m "fix: resolve login issue"          # Bug fix
git commit -m "docs: update README"               # Documentation
git commit -m "style: format code"                # Code formatting
git commit -m "refactor: improve feed algorithm"  # Code refactoring
git commit -m "test: add unit tests"              # Tests
```

---

## 🌿 Branches Ke Saath Kaam Karna (Recommended)

### New feature ke liye branch banana:

```bash
# Naya branch banayein aur switch karein
git checkout -b feature/friends-map-improvements

# Changes karein aur commit karein
git add .
git commit -m "feat: improve friends map UI"

# GitHub pe push karein
git push origin feature/friends-map-improvements

# GitHub pe Pull Request banayein
# Merge ke baad main branch mein wapas aayein
git checkout main
git pull origin main
```

---

## 🔄 Latest Changes Pull Karna (Team Work)

```bash
# Main branch mein latest changes lana
git checkout main
git pull origin main

# Agar conflicts aayein to manually resolve karein
```

---

## 🗑️ Git History Cleanup (Optional)

Agar commit history saaf karni ho:

```bash
# Pichli commit ko amend karein (message change karna)
git commit --amend -m "new message"

# Last commit undo karein (changes rahenge)
git reset --soft HEAD~1

# Last commit completely remove karein
git reset --hard HEAD~1
```

⚠️ **Warning:** `--hard` se data loss ho sakta hai. Carefully use karein!

---

## 📊 Current Repository Status

```bash
# Local repository info
cd ~/insta-clone
git log --oneline -5          # Last 5 commits
git branch                     # All local branches
git remote -v                  # Remote repositories
git status                     # Current status
```

---

## 🎯 Repository Features Setup (GitHub)

### 1. Repository Description Add Karein:
GitHub repository page pe jaake **About** section mein edit karein:
- **Description:** "Full-stack social media platform with 20+ features"
- **Website:** Your demo URL (optional)
- **Topics:** `react-native`, `nestjs`, `postgresql`, `social-media`, `typescript`

### 2. Repository Settings:
- **Settings** → **General**
- Enable **Issues** ✅
- Enable **Pull Requests** ✅
- Enable **Discussions** (optional)

### 3. Add README Badges (Optional):
README.md mein top pe ye add kar sakte hain:

```markdown
![Node.js](https://img.shields.io/badge/Node.js-20+-green)
![TypeScript](https://img.shields.io/badge/TypeScript-5.4-blue)
![React Native](https://img.shields.io/badge/React%20Native-0.74-61DAFB)
![License](https://img.shields.io/badge/License-MIT-yellow)
```

---

## 🔒 Security Best Practices

### ❌ Kabhi bhi commit na karein:
- `.env` files (already .gitignore mein hai)
- API keys aur secrets
- Database passwords
- AWS credentials
- Personal tokens

### ✅ Agar galti se commit ho gaye:

```bash
# File ko git se remove karein (but locally rakhein)
git rm --cached apps/backend/.env
git commit -m "remove .env file"
git push origin main

# GitHub pe jaake password/key change karein!
```

---

## 📞 Common Git Commands Cheatsheet

```bash
# Repository status
git status                    # Changes dekhein
git log                       # Commit history
git diff                      # Changes dekho (uncommitted)

# Branches
git branch                    # All branches list
git branch feature-name       # Naya branch
git checkout branch-name      # Branch switch
git checkout -b new-branch    # Create + switch

# Remote
git remote -v                 # Remote repositories
git fetch origin              # Remote se changes fetch
git pull origin main          # Fetch + merge
git push origin branch-name   # Push to remote

# Undo changes
git checkout -- filename      # File ke changes discard
git reset HEAD filename       # Unstage file
git reset --soft HEAD~1       # Last commit undo

# Clean up
git clean -fd                 # Untracked files delete
```

---

## ✅ Success! 🎉

Aapka Insta Clone project ab GitHub pe successfully upload ho gaya hai!

**Next Steps:**
1. ✅ Repository ko star karein (optional)
2. ✅ SETUP_GUIDE.md follow karke project run karein
3. ✅ Features test karein
4. ✅ Apne improvements add karein
5. ✅ New commits push karte rahein

**Share karein:** Repository link apne friends/portfolio ke saath share kar sakte hain!

---

**Repository URL:** `https://github.com/YOUR_USERNAME/insta-clone`

Happy Coding! 🚀
