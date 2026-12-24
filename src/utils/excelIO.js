import { normalizeText, parseStudentRows, parseGradeRows, summarizeProblems, workbookInput } from './importParsing';
import { parseCsv, rowsToObjects } from './sheetRows';

// Les bibliothèques Excel ne sont téléchargées qu'au premier export ou import. `worker: false` : les fichiers d'une
// classe sont petits, et la lecture reste ainsi possible là où les « workers » sont bloqués.
const loadReader = () => import('read-excel-file/browser').then((m) => m.readSheet);
const loadWriter = () => import('write-excel-file/browser').then((m) => m.default);

/** Cellule d'export : vide (`null`) pour une valeur absente ou un nombre non calculable, telle quelle sinon. */
export const exportCell = (v) => (v === '' || v === undefined || (typeof v === 'number' && !Number.isFinite(v)) ? null : v);

/** Fichier .xlsx d'une feuille, téléchargé par le navigateur. */
const downloadSheet = async (rows, sheet, fileName) => {
    const writeExcelFile = await loadWriter();
    const data = rows.map((row) => row.map(exportCell));
    await writeExcelFile(data, { sheet, worker: false }).toFile(fileName);
};

/** Fichier refusé parce qu'il est au format .xls d'Excel 97-2003 : le message dit comment le convertir. */
const OLD_XLS = 'Ce fichier est au format .xls (Excel 97-2003), que l\'application ne lit pas. Ouvrez-le dans Excel, choisissez « Enregistrer sous » puis « Classeur Excel (.xlsx) », et importez le nouveau fichier.';

export const createExcelHandlers = ({
    students, classes, subjects, selectedClass, selectedTrimester,
    getGrade, calculateAverage, getMention,
    addClass, addStudent, updateGrade, showNotification,
}) => {
    const exportFile = async (rows, sheet, fileName, successMessage) => {
        try {
            await downloadSheet(rows, sheet, fileName);
            showNotification(successMessage);
        } catch (err) {
            console.error('Erreur export Excel:', err);
            showNotification('Le fichier Excel n\'a pas pu être créé. Réessayez.', undefined, 'error');
        }
    };

    const exportClassGrades = async () => {
        if (!selectedClass) { showNotification('Veuillez sélectionner une classe', undefined, 'warning'); return; }
        const classStudents = students.filter(s => s.classId === selectedClass);
        const className = classes.find(c => c.id === selectedClass)?.name || 'Classe';
        const data = [['Nom', 'Prénom', ...subjects.map(s => s.name), 'Moyenne']];
        classStudents.forEach(student => {
            const row = [student.lastName, student.firstName];
            subjects.forEach(subject => {
                const grade = getGrade(student.id, subject.id, selectedTrimester);
                row.push(grade?.value || '');
            });
            row.push(calculateAverage(student.id, selectedTrimester));
            data.push(row);
        });
        await exportFile(data, `Trimestre ${selectedTrimester}`, `Notes_${className}_T${selectedTrimester}.xlsx`, 'Fichier Excel exporté !');
    };

    const exportRanking = async () => {
        if (!selectedClass) { showNotification('Veuillez sélectionner une classe', undefined, 'warning'); return; }
        const classStudents = students.filter(s => s.classId === selectedClass);
        const className = classes.find(c => c.id === selectedClass)?.name || 'Classe';
        const ranking = classStudents
            .map(student => ({ student, average: parseFloat(calculateAverage(student.id, selectedTrimester)) }))
            .sort((a, b) => b.average - a.average);
        const data = [['Rang', 'Nom', 'Prénom', 'Moyenne', 'Mention']];
        ranking.forEach((item, index) => {
            const mention = getMention(item.average);
            data.push([index + 1, item.student.lastName, item.student.firstName, item.average, mention.text]);
        });
        await exportFile(data, 'Classement', `Classement_${className}_T${selectedTrimester}.xlsx`, 'Classement exporté !');
    };

    /** Lit la première feuille d'un fichier Excel ou CSV : tableau de lignes { colonne: valeur }. */
    const readSheetRows = async (file) => {
        const buffer = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.onerror = () => reject(new Error('lecture impossible'));
            reader.readAsArrayBuffer(file);
        });
        const { data, type } = workbookInput(new Uint8Array(buffer));
        if (type === 'xls') throw Object.assign(new Error('format .xls'), { userMessage: OLD_XLS });
        if (type === 'csv') return rowsToObjects(parseCsv(data));
        const readSheet = await loadReader();
        return rowsToObjects(await readSheet(data, { worker: false }));
    };

    /** Crée les élèves d'un import ; les classes absentes sont créées une seule fois chacune. */
    const importStudentRows = async (rawRows) => {
        const { valid, problems, fatal } = parseStudentRows(rawRows, { classes, students });
        if (fatal) { showNotification(fatal, undefined, 'error'); return; }
        const classByName = new Map(classes.map(c => [normalizeText(c.name), c]));
        let imported = 0;
        let failed = 0;
        for (const row of valid) {
            try {
                const key = normalizeText(row.className);
                let classObj = classByName.get(key);
                if (!classObj) {
                    classObj = await addClass(row.className);
                    classByName.set(key, classObj);
                }
                await addStudent(row.firstName, row.lastName, classObj.id);
                imported++;
            } catch (err) {
                failed++;
                console.error('Erreur import élève:', err);
            }
        }
        const skipped = summarizeProblems(problems);
        const parts = [`${imported} élève(s) importé(s)`];
        if (failed) parts.push(`${failed} échec(s) d'enregistrement`);
        if (problems.length) parts.push(`${problems.length} ligne(s) ignorée(s) (${skipped})`);
        showNotification(parts.join(', '), undefined, failed ? 'error' : problems.length ? 'warning' : 'success');
    };

    /** Enregistre les notes d'un import dans la classe sélectionnée. */
    const importGradeRows = async (rawRows) => {
        const classStudents = students.filter(s => s.classId === selectedClass);
        const { updates, problems, ignoredColumns, fatal } = parseGradeRows(rawRows, { students: classStudents, subjects });
        if (fatal) { showNotification(fatal, undefined, 'error'); return; }
        let imported = 0;
        let failed = 0;
        for (const { studentId, subjectId, value } of updates) {
            // Le fichier contient la note finale : on remplace les sous-notes et le bonus, mais
            // on conserve l'appréciation (non fournie = inchangée).
            const result = await updateGrade(studentId, subjectId, selectedTrimester, value, undefined, {
                interro: null, devoir: null, composition: null, bonus: null,
            });
            if (result?.success === false) failed++; else imported++;
        }
        const parts = [`${imported} note(s) importée(s)`];
        if (failed) parts.push(`${failed} échec(s) : vérifiez vos droits et votre connexion`);
        if (problems.length) parts.push(`${problems.length} valeur(s) ou ligne(s) ignorée(s) (${summarizeProblems(problems)})`);
        if (ignoredColumns.length) parts.push(`colonne(s) non reconnue(s) : ${ignoredColumns.join(', ')}`);
        showNotification(parts.join(', '), undefined, failed ? 'error' : (problems.length || ignoredColumns.length) ? 'warning' : 'success');
    };

    /** Lit le fichier choisi puis le traite ; un fichier illisible est signalé, jamais ignoré en silence. */
    const handleFile = (process) => async (event) => {
        const input = event.target;
        const file = input.files?.[0];
        if (!file) return;
        try {
            await process(await readSheetRows(file));
        } catch (err) {
            console.error('Erreur import:', err);
            showNotification(err?.userMessage || 'Fichier illisible : choisissez un fichier Excel (.xlsx) ou CSV valide', undefined, 'error');
        } finally {
            input.value = ''; // permet de choisir à nouveau le même fichier après correction
        }
    };

    const importStudents = handleFile(importStudentRows);
    const importGrades = async (event) => {
        if (!selectedClass) {
            showNotification('Veuillez sélectionner une classe d\'abord', undefined, 'warning');
            if (event.target) event.target.value = '';
            return;
        }
        return handleFile(importGradeRows)(event);
    };

    return { exportClassGrades, exportRanking, importStudents, importGrades, importStudentRows, importGradeRows };
};
