import { useCallback, useMemo, useRef, useState, memo } from 'react';
import PropTypes from 'prop-types';
import { useDispatch } from 'react-redux';
import {
  Box,
  Button,
  ButtonGroup,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import CancelIcon from '@mui/icons-material/Cancel';
import DeleteIcon from '@mui/icons-material/Delete';
import DoneIcon from '@mui/icons-material/Done';
import FileCopyIcon from '@mui/icons-material/FileCopy';
import FlipToFrontIcon from '@mui/icons-material/FlipToFront';

import { useContent } from 'core/ContentCollector';
import { $addFolder, $removeFolder, $setFolderData } from '../slice';

/* eslint-disable react/prop-types */
function FolderNameSelect({
  folderList,
  currentFolder,
  onSelect,
  onCreate,
  onRemove,
}) {
  return (
    <Stack direction="row" sx={{ width: '100%', gap: 1 }}>
      <Select
        // 왜 인진 모르겠고 width값을 잡아주기만 하면 flexGrow를 통한 크기 조절 문제가 해결됨
        sx={{ flexGrow: 1, width: 0 }}
        value={currentFolder}
        onChange={onSelect}
      >
        {folderList.map((name) => (
          <MenuItem key={name} value={name}>
            {name === '_shared_' ? '공용 폴더' : name}
          </MenuItem>
        ))}
      </Select>
      <ButtonGroup>
        <Button startIcon={<AddIcon />} onClick={onCreate}>
          추가
        </Button>
        <Button
          startIcon={<DeleteIcon />}
          disabled={currentFolder === '_shared_'}
          onClick={onRemove}
        >
          삭제
        </Button>
      </ButtonGroup>
    </Stack>
  );
}

const nameRegex = /^[0-9a-zA-Zㄱ-힣]*$/;
function FolderNameInput({ initialValue, validate, onDone, onCancel }) {
  const [text, setText] = useState(initialValue);

  const isError = validate(text);

  const handleChange = (e) => {
    if (!nameRegex.test(e.target.value)) return;
    setText(e.target.value);
  };

  const handleKeyUp = (e) => {
    if (e.key === 'Enter' && !isError) onDone(text);
    if (e.key === 'Escape') onCancel();
  };

  return (
    <Stack direction="row" sx={{ width: '100%', gap: 1 }}>
      <TextField
        sx={{ flexGrow: 1, width: 0 }}
        autoFocus
        size="small"
        value={text}
        error={isError}
        onChange={handleChange}
        onFocus={(e) => e.target.select()}
        onKeyUp={handleKeyUp}
      />
      <ButtonGroup>
        <Button
          startIcon={<DoneIcon />}
          disabled={isError}
          onClick={() => onDone(text)}
        >
          확인
        </Button>
        <Button startIcon={<CancelIcon />} onClick={onCancel}>
          취소
        </Button>
      </ButtonGroup>
    </Stack>
  );
}

function Toolbar({
  moving,
  disabled,
  onMove,
  onCopy,
  onCancel,
  onMoving,
  onRemove,
}) {
  return (
    <>
      <Stack direction="row" sx={{ justifyContent: 'end' }}>
        {moving && (
          <>
            <Button
              variant="text"
              startIcon={<FlipToFrontIcon />}
              disabled={disabled}
              name="move"
              onClick={onMove}
            >
              이동
            </Button>
            <Button
              variant="text"
              startIcon={<FileCopyIcon />}
              disabled={disabled}
              name="copy"
              onClick={onCopy}
            >
              복사
            </Button>
            <Button
              variant="text"
              startIcon={<CancelIcon />}
              onClick={onCancel}
            >
              취소
            </Button>
          </>
        )}
        {!moving && (
          <>
            <Button
              variant="text"
              startIcon={<FlipToFrontIcon />}
              disabled={disabled}
              onClick={onMoving}
            >
              이동/복사
            </Button>
            <Button
              variant="text"
              startIcon={<DeleteIcon />}
              disabled={disabled}
              onClick={onRemove}
            >
              선택 삭제
            </Button>
          </>
        )}
      </Stack>
      <Divider />
    </>
  );
}

/* eslint-enable react/prop-types */

function GalleryManager({ gallery }) {
  const dispatch = useDispatch();
  const { channel: channelInfo } = useContent();

  const [fromFolder, setFromFolder] = useState('_shared_');
  const [toFolder, setToFolder] = useState('_shared_');
  const [createFolder, setCreateFolder] = useState(false);
  const [moveList, setMoveList] = useState(null);
  const [selection, setSelection] = useState([]);
  const [confirm, setConfirm] = useState(false);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const resolveRef = useRef(null);

  const folderList = useMemo(() => Object.keys(gallery), [gallery]);
  const currentFolder = moveList ? toFolder : fromFolder;
  const rows = useMemo(
    () => gallery[currentFolder] ?? [],
    [gallery, currentFolder],
  );

  // 보고 있던 폴더가 다른 탭에서 삭제되면 공용 폴더로 전환
  const isRemoved = (folder) =>
    folder !== '_shared_' && !Object.hasOwn(gallery, folder);
  if (isRemoved(currentFolder)) setConfirm(false);
  if (isRemoved(toFolder)) setToFolder('_shared_');
  if (isRemoved(fromFolder)) {
    setFromFolder('_shared_');
    setMoveList(null);
    setSelection([]);
  }

  const [pageFolder, setPageFolder] = useState(currentFolder);
  if (pageFolder !== currentFolder) {
    setPageFolder(currentFolder);
    setPage(0);
  }

  const safePage = Math.min(
    page,
    Math.max(0, Math.ceil(rows.length / pageSize) - 1),
  );
  const pagedRows = useMemo(
    () => rows.slice(safePage * pageSize, safePage * pageSize + pageSize),
    [rows, safePage, pageSize],
  );

  const handleSelectAll = useCallback(
    (e) => {
      setSelection(e.target.checked ? pagedRows.map((r) => r.url) : []);
    },
    [pagedRows],
  );

  const handleSelectRow = useCallback((url) => {
    setSelection((prev) =>
      prev.includes(url) ? prev.filter((s) => s !== url) : [...prev, url],
    );
  }, []);

  const handleSelctFolder = useCallback(
    (e) => {
      if (moveList) {
        setToFolder(e.target.value);
        return;
      }
      setFromFolder(e.target.value);
      setSelection([]);
    },
    [moveList],
  );

  const handleCreateFolder = useCallback(
    (folder) => {
      dispatch($addFolder(folder));
      if (moveList) setToFolder(folder);
      else setFromFolder(folder);
      setCreateFolder(false);
    },
    [dispatch, moveList],
  );

  const handleRemoveFolder = useCallback(async () => {
    setConfirm(true);
    const result = await new Promise((resolve) => {
      resolveRef.current = resolve;
    });

    if (!result) {
      setConfirm(false);
      return;
    }

    if (currentFolder === fromFolder) {
      setFromFolder('_shared_');
      setMoveList(null);
      setSelection([]);
    }
    if (currentFolder === toFolder) setToFolder('_shared_');
    dispatch($removeFolder(currentFolder));
    setConfirm(false);
  }, [dispatch, currentFolder, fromFolder, toFolder]);

  const handleToggle = useCallback(() => {
    if (moveList) {
      setMoveList(null);
      return;
    }
    const list = rows.filter((row) => selection.includes(row.url));
    setMoveList(list);
  }, [rows, selection, moveList]);

  const handleMove = useCallback(() => {
    const to = gallery[toFolder];
    const from = gallery[fromFolder];
    const updatedTo = [...to, ...moveList]
      .reverse()
      .filter(
        (t, index, arr) => index === arr.findIndex((i) => i.url === t.url),
      )
      .reverse();
    const updatedFrom = from.filter(
      (f) => !moveList.some((m) => m.url === f.url),
    );

    dispatch($setFolderData({ folder: toFolder, list: updatedTo }));
    dispatch($setFolderData({ folder: fromFolder, list: updatedFrom }));
    setSelection([]);
    setFromFolder(toFolder);
    setMoveList(null);
  }, [gallery, toFolder, fromFolder, moveList, dispatch]);

  const handleCopy = useCallback(() => {
    const to = gallery[toFolder];
    const updatedTo = [...to, ...moveList]
      .reverse()
      .filter(
        (t, index, arr) => index === arr.findIndex((i) => i.url === t.url),
      )
      .reverse();

    dispatch($setFolderData({ folder: toFolder, list: updatedTo }));
    setSelection([]);
    setFromFolder(toFolder);
    setMoveList(null);
  }, [gallery, toFolder, moveList, dispatch]);

  const handleRemove = useCallback(() => {
    const from = gallery[fromFolder];
    const updatedFrom = from.filter((f) => !selection.some((s) => s === f.url));
    dispatch($setFolderData({ folder: fromFolder, list: updatedFrom }));
    setSelection([]);
  }, [gallery, fromFolder, selection, dispatch]);

  const handleMemoBlur = useCallback(
    (row, value) => {
      if (row.memo !== value) {
        const updatedRows = rows.map((r) =>
          r.url === row.url ? { ...r, memo: value } : r,
        );
        dispatch($setFolderData({ folder: currentFolder, list: updatedRows }));
      }
    },
    [currentFolder, rows, dispatch],
  );

  const handleConfirmDone = useCallback(() => {
    resolveRef.current(true);
  }, []);

  const handleConfirmClose = useCallback(() => {
    resolveRef.current(false);
  }, []);

  return (
    <>
      <Stack sx={{ width: '100%' }}>
        <Box sx={{ marginBottom: 1 }}>
          {createFolder ? (
            <FolderNameInput
              initialValue={channelInfo.id}
              validate={(input) => input === '' || folderList.includes(input)}
              onDone={handleCreateFolder}
              onCancel={() => setCreateFolder(false)}
            />
          ) : (
            <FolderNameSelect
              folderList={folderList}
              currentFolder={currentFolder}
              onSelect={handleSelctFolder}
              onCreate={() => setCreateFolder(true)}
              onRemove={handleRemoveFolder}
            />
          )}
        </Box>
        <Paper variant="outlined">
          <Toolbar
            moving={!!moveList}
            disabled={
              moveList ? fromFolder === toFolder : !(selection.length > 0)
            }
            onMove={handleMove}
            onCopy={handleCopy}
            onCancel={handleToggle}
            onMoving={handleToggle}
            onRemove={handleRemove}
          />
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  {!moveList && (
                    <TableCell padding="checkbox">
                      <Checkbox
                        indeterminate={
                          selection.length > 0 &&
                          selection.length < pagedRows.length
                        }
                        checked={
                          pagedRows.length > 0 &&
                          selection.length === pagedRows.length
                        }
                        onChange={handleSelectAll}
                      />
                    </TableCell>
                  )}
                  <TableCell sx={{ width: 200 }}>이미지 주소</TableCell>
                  <TableCell>메모</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {pagedRows.length === 0 ? (
                  <TableRow sx={{ height: 100 }}>
                    <TableCell colSpan={3} align="center">
                      저장된 자짤이 없습니다.
                    </TableCell>
                  </TableRow>
                ) : (
                  pagedRows.map((row) => (
                    <TableRow
                      key={`${currentFolder}:${row.url}`}
                      sx={{ height: 40 }}
                    >
                      {!moveList && (
                        <TableCell padding="checkbox">
                          <Checkbox
                            checked={selection.includes(row.url)}
                            onChange={(e) => {
                              e.stopPropagation();
                              handleSelectRow(row.url);
                            }}
                          />
                        </TableCell>
                      )}
                      <TableCell>
                        <Box
                          sx={{
                            width: 200,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {row.url}
                        </Box>
                      </TableCell>
                      <TableCell sx={{ cursor: 'text' }}>
                        <input
                          key={row.memo ?? ''}
                          defaultValue={row.memo}
                          onBlur={(e) => handleMemoBlur(row, e.target.value)}
                          style={{
                            width: '100%',
                            border: 'none',
                            outline: 'none',
                            fontSize: 'inherit',
                          }}
                        />
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
          <TablePagination
            component="div"
            count={rows.length}
            page={safePage}
            rowsPerPage={pageSize}
            rowsPerPageOptions={[10, 25, 50, 100]}
            onPageChange={(_, newPage) => setPage(newPage)}
            onRowsPerPageChange={(e) => {
              setPageSize(parseInt(e.target.value, 10));
              setPage(0);
            }}
          />
        </Paper>
      </Stack>
      <Dialog open={confirm} onClose={handleConfirmClose}>
        <DialogTitle>폴더 삭제</DialogTitle>
        <DialogContent>{`'${currentFolder}' 폴더를 삭제합니까?`}</DialogContent>
        <DialogActions>
          <Button onClick={handleConfirmDone}>예</Button>
          <Button variant="contained" onClick={handleConfirmClose}>
            아니오
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

GalleryManager.propTypes = {
  gallery: PropTypes.object,
};

export default memo(GalleryManager);
